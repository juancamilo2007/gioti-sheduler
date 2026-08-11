import re
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Empleado, Semana, Turno, Entrega, Participante

def get_day_columns(date_str: str):
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        ayer = dt - timedelta(days=1)
        dias = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"]
        return dias[dt.weekday()], dias[ayer.weekday()]
    except:
        return "lunes", None

def parse_time(time_str: str):
    match = re.search(r'(\d{1,2}:\d{2})', time_str)
    if not match:
        raise ValueError("Invalid time")
    return datetime.strptime(match.group(1), "%H:%M").time()

def evaluar_disponibilidad(turno_hoy: str, turno_ayer: str, entrega_hora: str):
    if "descanso" in turno_hoy.lower():
        return False, "Está en descanso hoy"

    try:
        h_entrega = parse_time(entrega_hora)
        dt_entrega = datetime.combine(datetime.today(), h_entrega)
        
        # 1. Chequear si sale de turno de noche de ayer (ej. 21:30 - 05:30)
        if turno_ayer and "descanso" not in turno_ayer.lower():
            partes_ayer = turno_ayer.replace("GIOTI", "").strip().split("-")
            if len(partes_ayer) == 2:
                ini_ayer = parse_time(partes_ayer[0].strip())
                fin_ayer = parse_time(partes_ayer[1].strip())
                # Si es nocturno (termina al día siguiente, es decir hoy)
                if ini_ayer > fin_ayer:
                    dt_fin_ayer = datetime.combine(datetime.today(), fin_ayer)
                    diff_horas = (dt_entrega - dt_fin_ayer).total_seconds() / 3600
                    # Si la entrega es hoy y pasaron menos de 12 horas desde que salió a las 5am
                    if 0 <= diff_horas < 12:
                        return False, f"Descanso post-turno nocturno (< 12h)"

        # 2. Chequear el turno de hoy
        partes = turno_hoy.replace("GIOTI", "").strip().split("-")
        if len(partes) != 2:
            return False, "Formato de turno inválido"
            
        inicio_turno = parse_time(partes[0].strip())
        fin_turno = parse_time(partes[1].strip())
        
        if inicio_turno <= fin_turno:
            # Turno de día (ej 05:30 - 13:30)
            if inicio_turno <= h_entrega <= fin_turno:
                return False, f"Ocupado en turno ({turno_hoy})"
        else:
            # Turno nocturno hoy (ej. entra 21:30, sale 05:30 de mañana)
            # Quien trabaja de noche debe dormir de día. No puede hacer entregas antes de su turno.
            return False, f"Descanso pre-turno nocturno ({turno_hoy})"
            
        return True, ""
    except Exception as e:
        return False, "Error evaluando turno"

def get_recomendaciones(db: Session, semana_id: int, fecha: str, hora: str, cantidad: int):
    turnos = db.query(Turno).filter(Turno.semana_id == semana_id).all()
    dia_columna, dia_ayer_columna = get_day_columns(fecha)
    
    disponibles = []
    no_disponibles = []
    
    for t in turnos:
        empleado = db.query(Empleado).filter(Empleado.id == t.empleado_id).first()
        if not empleado: continue
        
        turno_hoy = getattr(t, dia_columna) or ""
        turno_ayer = getattr(t, dia_ayer_columna) if dia_ayer_columna else ""
        
        if not turno_hoy:
            no_disponibles.append({"empleado": empleado.nombre, "razon": "Sin turno asignado"})
            continue
            
        is_avail, reason = evaluar_disponibilidad(turno_hoy, turno_ayer, hora)
        
        if not is_avail:
            no_disponibles.append({"empleado": empleado.nombre, "razon": reason})
        else:
            entregas_previas = db.query(Participante).join(Entrega).filter(
                Participante.empleado_id == empleado.id,
                Entrega.fecha == fecha
            ).count()
            
            disponibles.append({
                "empleado_id": empleado.id,
                "empleado": empleado.nombre,
                "turno": turno_hoy,
                "entregas_previas": entregas_previas
            })
            
    disponibles.sort(key=lambda x: x["entregas_previas"])
    
    for i, disp in enumerate(disponibles):
        disp["recomendado"] = i < cantidad
    
    return {
        "disponibles": disponibles,
        "no_disponibles": no_disponibles
    }
