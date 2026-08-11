import os
from typing import List
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models
from pdf_parser import process_teams_pdf
from engine import get_recomendaciones
from pydantic import BaseModel

Base.metadata.create_all(bind=engine)

app = FastAPI(title="GIOTI Scheduler API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Para dev, permitir todo
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("../uploads", exist_ok=True)

@app.get("/")
def read_root():
    return {"message": "API GIOTI Scheduler Funcional"}

@app.get("/dashboard-stats/")
def get_dashboard_stats(db: Session = Depends(get_db)):
    personas = db.query(models.Empleado).count()
    entregas = db.query(models.Entrega).count()
    ultima_semana = db.query(models.Semana).order_by(models.Semana.id.desc()).first()
    
    return {
        "personas_activas": personas,
        "entregas_programadas": entregas,
        "ultima_semana": ultima_semana.pdf_path if ultima_semana else "Ninguno"
    }

from datetime import datetime, timedelta
from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException

@app.post("/upload-pdf/")
async def upload_pdf(file: UploadFile = File(...), fecha_inicio: str = Form(...), db: Session = Depends(get_db)):
    file_location = f"../uploads/{file.filename}"
    with open(file_location, "wb+") as file_object:
        file_object.write(file.file.read())
    
    # Calcular fecha fin (fecha_inicio + 6 días)
    try:
        dt_inicio = datetime.strptime(fecha_inicio, "%Y-%m-%d")
        dt_fin = dt_inicio + timedelta(days=6)
        fecha_fin = dt_fin.strftime("%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=400, detail="Formato de fecha inválido, se esperaba YYYY-MM-DD")
    
    # Procesar
    try:
        semana = process_teams_pdf(file_location, db, fecha_inicio, fecha_fin)
        return {"message": "PDF procesado exitosamente", "semana_id": semana.id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class RecomendacionReq(BaseModel):
    semana_id: int
    fecha: str
    hora: str
    cantidad: int

@app.post("/recomendaciones/")
def recomendaciones(req: RecomendacionReq, db: Session = Depends(get_db)):
    # Buscar semana donde req.fecha esté entre fecha_inicio y fecha_fin
    semana_valida = db.query(models.Semana).filter(
        models.Semana.fecha_inicio <= req.fecha,
        models.Semana.fecha_fin >= req.fecha
    ).first()
    
    if not semana_valida:
        return {
            "recomendados": [], 
            "otros_disponibles": [], 
            "no_disponibles": [{"empleado": "Sistema", "razon": f"No hay turnos cargados para la fecha {req.fecha}. Sube el PDF correspondiente."}]
        }
    
    return get_recomendaciones(db, semana_valida.id, req.fecha, req.hora, req.cantidad)

class ParticipanteReq(BaseModel):
    empleado_id: int
    estado: str

class EntregaReq(BaseModel):
    fecha: str
    hora: str
    servicio: str
    participantes: List[ParticipanteReq]

@app.post("/entregas/")
def crear_entrega(req: EntregaReq, db: Session = Depends(get_db)):
    entrega = models.Entrega(fecha=req.fecha, hora=req.hora, servicio=req.servicio)
    db.add(entrega)
    db.commit()
    db.refresh(entrega)
    
    for p in req.participantes:
        part = models.Participante(
            entrega_id=entrega.id,
            empleado_id=p.empleado_id,
            estado=p.estado
        )
        db.add(part)
    db.commit()
    
    return {"message": "Entrega y participantes guardados exitosamente", "entrega_id": entrega.id}

@app.get("/entregas/")
def obtener_entregas(db: Session = Depends(get_db)):
    entregas = db.query(models.Entrega).order_by(models.Entrega.id.desc()).all()
    resultado = []
    for e in entregas:
        participantes_db = db.query(models.Participante).filter(models.Participante.entrega_id == e.id).all()
        parts = []
        for p in participantes_db:
            empleado = db.query(models.Empleado).filter(models.Empleado.id == p.empleado_id).first()
            if empleado:
                parts.append({
                    "id": p.id, 
                    "empleado_id": empleado.id, 
                    "empleado": {"nombre": empleado.nombre},
                    "estado": p.estado
                })
        resultado.append({
            "id": e.id,
            "fecha": e.fecha,
            "hora": e.hora,
            "servicio": e.servicio,
            "estado": e.estado,
            "participantes": parts
        })
    return resultado

@app.put("/entregas/{entrega_id}")
def actualizar_entrega(entrega_id: int, req: EntregaReq, db: Session = Depends(get_db)):
    entrega = db.query(models.Entrega).filter(models.Entrega.id == entrega_id).first()
    if not entrega:
        raise HTTPException(status_code=404, detail="Entrega no encontrada")
        
    entrega.fecha = req.fecha
    entrega.hora = req.hora
    entrega.servicio = req.servicio
    db.commit()
    
    db.query(models.Participante).filter(models.Participante.entrega_id == entrega_id).delete()
    
    for p in req.participantes:
        part = models.Participante(
            entrega_id=entrega.id,
            empleado_id=p.empleado_id,
            estado=p.estado
        )
        db.add(part)
    db.commit()
    
    return {"message": "Entrega actualizada exitosamente"}

class EstadoReq(BaseModel):
    estado: str

@app.put("/entregas/{entrega_id}/estado")
def actualizar_estado_entrega(entrega_id: int, req: EstadoReq, db: Session = Depends(get_db)):
    entrega = db.query(models.Entrega).filter(models.Entrega.id == entrega_id).first()
    if not entrega:
        raise HTTPException(status_code=404, detail="Entrega no encontrada")
    entrega.estado = req.estado
    db.commit()
    return {"message": "Estado actualizado"}

@app.put("/participantes/{participante_id}/estado")
def actualizar_estado_participante(participante_id: int, req: EstadoReq, db: Session = Depends(get_db)):
    part = db.query(models.Participante).filter(models.Participante.id == participante_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Participante no encontrado")
    part.estado = req.estado
    db.commit()
    return {"message": "Asistencia actualizada"}

@app.delete("/entregas/{entrega_id}")
def eliminar_entrega(entrega_id: int, db: Session = Depends(get_db)):
    entrega = db.query(models.Entrega).filter(models.Entrega.id == entrega_id).first()
    if not entrega:
        raise HTTPException(status_code=404, detail="Entrega no encontrada")
        
    db.query(models.Participante).filter(models.Participante.entrega_id == entrega_id).delete()
    db.delete(entrega)
    db.commit()
    
    return {"message": "Entrega eliminada exitosamente"}

from fastapi.responses import FileResponse

@app.get("/semanas/")
def obtener_semanas(db: Session = Depends(get_db)):
    semanas = db.query(models.Semana).order_by(models.Semana.id.desc()).all()
    return semanas

@app.get("/download-pdf/{semana_id}")
def descargar_pdf(semana_id: int, db: Session = Depends(get_db)):
    semana = db.query(models.Semana).filter(models.Semana.id == semana_id).first()
    if not semana:
        raise HTTPException(status_code=404, detail="Semana no encontrada")
    
    file_path = f"../uploads/{semana.pdf_path}"
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="El archivo PDF no existe físicamente en el servidor")
        
    return FileResponse(path=file_path, filename=semana.pdf_path, media_type='application/pdf')

@app.delete("/semanas/{semana_id}")
def eliminar_semana(semana_id: int, db: Session = Depends(get_db)):
    semana = db.query(models.Semana).filter(models.Semana.id == semana_id).first()
    if not semana:
        raise HTTPException(status_code=404, detail="Semana no encontrada")
    
    # 1. Eliminar archivo físico
    file_path = f"../uploads/{semana.pdf_path}"
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except:
            pass # Ignorar si falla el borrado físico por permisos
            
    # 2. Eliminar turnos asociados a la semana
    db.query(models.Turno).filter(models.Turno.semana_id == semana_id).delete()
    
    # 3. Eliminar registro de la semana
    db.delete(semana)
    db.commit()
    
    return {"message": "Semana, turnos y archivo eliminados exitosamente"}
