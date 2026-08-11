import sys
import os
import pytest
from datetime import time

# Agregamos la ruta del backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from engine import get_day_columns, parse_time, evaluar_disponibilidad, get_recomendaciones
from models import Empleado, Semana, Turno

# ---------------------------------------------------------
# PRUEBAS PARA parse_time (Leer horas de los turnos)
# ---------------------------------------------------------
def test_parse_time_valido():
    # Actuar
    resultado = parse_time("GIOTI 14:30 - 22:30")
    # Afirmar: Debe extraer solo el 14:30
    assert resultado == time(14, 30)

def test_parse_time_invalido():
    # Truco pro: Cuando queremos probar que nuestro código LANZA UN ERROR (lo cual es bueno si el dato es malo)
    # usamos pytest.raises
    with pytest.raises(ValueError):
        parse_time("Turno Libre") # Como no hay hora, debe dar error ValueError

# ---------------------------------------------------------
# PRUEBAS PARA get_day_columns (Saber qué día de la semana es)
# ---------------------------------------------------------
def test_get_day_columns():
    # 2026-07-31 es un Viernes. Así que "hoy" es viernes, "ayer" fue jueves.
    dia_hoy, dia_ayer = get_day_columns("2026-07-31")
    assert dia_hoy == "viernes"
    assert dia_ayer == "jueves"

def test_get_day_columns_invalido():
    # Tu código está diseñado para devolver "lunes" y None si la fecha es basura
    dia_hoy, dia_ayer = get_day_columns("fecha-super-mala")
    assert dia_hoy == "lunes"
    assert dia_ayer is None

# ---------------------------------------------------------
# PRUEBAS PARA evaluar_disponibilidad (La lógica más difícil)
# ---------------------------------------------------------
def test_evaluar_disponibilidad_descanso():
    # Si el turno de hoy dice "descanso", NO debe estar disponible
    disponible, razon = evaluar_disponibilidad("Descanso", "", "10:00")
    assert disponible is False
    assert "descanso" in razon.lower()

def test_evaluar_disponibilidad_turno_dia():
    # Trabaja de 08:00 a 16:00. Entrega es a las 10:00 (¡Está trabajando!)
    disponible, razon = evaluar_disponibilidad("08:00 - 16:00", "", "10:00")
    assert disponible is False

    # Trabaja de 08:00 a 16:00. Entrega es a las 18:00 (¡Ya salió, está libre!)
    disponible, razon = evaluar_disponibilidad("08:00 - 16:00", "", "18:00")
    assert disponible is True

def test_evaluar_disponibilidad_turno_nocturno():
    # Trabaja de 22:00 (10 PM) a 06:00 (6 AM) de mañana. 
    # La entrega es a las 14:00 (2 PM). Debería estar durmiendo para su turno de noche.
    disponible, razon = evaluar_disponibilidad("22:00 - 06:00", "", "14:00")
    assert disponible is False
    assert "pre-turno nocturno" in razon.lower()

# ---------------------------------------------------------
# PRUEBAS PARA get_recomendaciones (Algoritmo de selección)
# ---------------------------------------------------------
def test_get_recomendaciones(db_session):
    # 1. Preparar: Crear empleados y turnos
    semana = Semana(fecha_inicio="2026-07-27", fecha_fin="2026-08-02")
    db_session.add(semana)
    db_session.commit()
    
    emp_disponible = Empleado(nombre="Juan Disponible")
    emp_ocupado = Empleado(nombre="Pedro Ocupado")
    emp_sinturno = Empleado(nombre="Luis Sin Turno")
    db_session.add_all([emp_disponible, emp_ocupado, emp_sinturno])
    db_session.commit()
    
    # 2026-07-31 es viernes
    # Juan sale a las 16:00
    t1 = Turno(empleado_id=emp_disponible.id, semana_id=semana.id, viernes="08:00 - 16:00")
    # Pedro trabaja hasta las 22:00
    t2 = Turno(empleado_id=emp_ocupado.id, semana_id=semana.id, viernes="14:00 - 22:00")
    # Luis tiene turno, pero el viernes está vacío
    t3 = Turno(empleado_id=emp_sinturno.id, semana_id=semana.id, viernes="")
    
    db_session.add_all([t1, t2, t3])
    db_session.commit()
    
    # 2. Actuar: Pedimos 1 recomendación a las 18:00
    res = get_recomendaciones(db_session, semana.id, "2026-07-31", "18:00", 1)
    
    # 3. Afirmar
    disponibles = res["disponibles"]
    no_disponibles = res["no_disponibles"]
    
    # Juan debería estar en disponibles
    assert len(disponibles) == 1
    assert disponibles[0]["empleado"] == "Juan Disponible"
    assert disponibles[0]["recomendado"] is True
    
    # Pedro y Luis deberían estar en no disponibles
    assert len(no_disponibles) == 2
    nombres_no_disp = [nd["empleado"] for nd in no_disponibles]
    assert "Pedro Ocupado" in nombres_no_disp
    assert "Luis Sin Turno" in nombres_no_disp
