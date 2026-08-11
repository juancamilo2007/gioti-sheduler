import pdfplumber
from sqlalchemy.orm import Session
from models import Empleado, Semana, Turno

def clean_text(text):
    if not text: return ""
    return text.replace('\n', ' ').strip()

def process_teams_pdf(file_path: str, db: Session, fecha_inicio: str, fecha_fin: str):
    nombre_archivo = file_path.split("/")[-1].split("\\")[-1]
    
    semana = Semana(
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
        pdf_path=nombre_archivo
    )
    db.add(semana)
    db.commit()
    db.refresh(semana)

    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            tables = page.extract_tables()
            for table in tables:
                for row in table:
                    if not row: continue
                    
                    # Eliminar columnas 'None' que pdfplumber inserta por avatares o bordes invisibles
                    clean_row = [c for c in row if c is not None]
                    
                    # Necesitamos al menos el nombre + 7 días = 8 columnas
                    if len(clean_row) < 8:
                        continue
                        
                    nombre_celda = str(clean_row[0]).strip()
                    if not nombre_celda or "Turnos" in nombre_celda or "0 turnos" in nombre_celda or "semana:" in nombre_celda.lower():
                        continue
                        
                    nombre = nombre_celda.split('\n')[0].strip()
                    if not nombre or nombre.lower() in ["leyenda"]:
                        continue

                    empleado = db.query(Empleado).filter(Empleado.nombre == nombre).first()
                    if not empleado:
                        empleado = Empleado(nombre=nombre)
                        db.add(empleado)
                        db.commit()
                        db.refresh(empleado)

                    turno = Turno(
                        empleado_id=empleado.id,
                        semana_id=semana.id,
                        lunes=clean_text(clean_row[1]),
                        martes=clean_text(clean_row[2]),
                        miercoles=clean_text(clean_row[3]),
                        jueves=clean_text(clean_row[4]),
                        viernes=clean_text(clean_row[5]),
                        sabado=clean_text(clean_row[6]),
                        domingo=clean_text(clean_row[7])
                    )
                    db.add(turno)
            db.commit()
            
    return semana
