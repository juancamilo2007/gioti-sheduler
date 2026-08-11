import sys
import os
from unittest.mock import patch, MagicMock

# Agregamos la ruta del backend para que encuentre los archivos
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pdf_parser import clean_text, process_teams_pdf
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base
from models import Empleado, Turno, Semana

# ---------------------------------------------------------
# 1. PRUEBAS DE LA FUNCIÓN PEQUEÑA (clean_text)
# ---------------------------------------------------------
def test_clean_text_con_saltos_de_linea():
    texto_sucio = "Hola\nMundo"
    resultado = clean_text(texto_sucio)
    assert resultado == "Hola Mundo"

def test_clean_text_con_espacios_extra():
    texto_sucio = "   Turno Mañana   "
    resultado = clean_text(texto_sucio)
    assert resultado == "Turno Mañana"

def test_clean_text_con_texto_vacio():
    texto_sucio = None
    resultado = clean_text(texto_sucio)
    assert resultado == ""

# ---------------------------------------------------------
# 2. PRUEBA DE LA FUNCIÓN GRANDE (process_teams_pdf)
# ---------------------------------------------------------

# Fíjate aquí: Le pasamos 'db_session' (y 'mock_pdfplumber') como parámetro a la función.
# ¡Magia! Pytest automáticamente va al archivo conftest.py, ejecuta db_session y nos entrega la BD lista.
@patch('pdf_parser.pdfplumber.open')
def test_process_teams_pdf(mock_pdfplumber, db_session):
    # PREPARAR (Configurar nuestro PDF de mentira)
    mock_pdf = MagicMock()
    mock_page = MagicMock()
    
    fila_valida = ["Juan Perez", "Mañana", "Tarde", "Libre", "Libre", "Mañana", "Tarde", "Libre"]
    fila_ignorada = ["Turnos", "algo", "", "", "", "", "", ""] 
    fila_con_nulos = ["Ana Gomez", None, "Mañana", "Tarde", "Libre", "Libre", "Mañana", "Tarde", "Libre"]
    
    mock_page.extract_tables.return_value = [[fila_valida, fila_ignorada, fila_con_nulos]]
    mock_pdf.pages = [mock_page]
    
    mock_pdfplumber.return_value.__enter__.return_value = mock_pdf

    # ACTUAR (Llamar a la función grande)
    # Ya no usamos db = SessionLocal(), usamos directamente el db_session que nos pasó pytest
    resultado = process_teams_pdf("reporte_falso.pdf", db_session, "2026-08-01", "2026-08-07")
    
    # AFIRMAR (Verificar que todo se guardó correctamente)
    assert resultado.fecha_inicio == "2026-08-01"
    assert resultado.pdf_path == "reporte_falso.pdf"
    
    empleados = db_session.query(Empleado).all()
    nombres = [e.nombre for e in empleados]
    assert len(empleados) == 2 
    assert "Juan Perez" in nombres
    assert "Ana Gomez" in nombres
    
    turnos = db_session.query(Turno).all()
    assert len(turnos) == 2
    
    # Ya no necesitamos el try/finally con el db.close() porque conftest.py se encarga de eso.
