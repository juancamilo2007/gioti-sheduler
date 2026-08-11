import sys
import os
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

# Aseguramos que Python encuentre nuestro código del backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import Base, get_db
import models  # <-- ¡Clave! Importamos los modelos para que Base sepa qué tablas existen
from main import app

# ---------------------------------------------------------
# 1. Base de Datos Centralizada para Pruebas
# ---------------------------------------------------------
from sqlalchemy.pool import StaticPool

# Usamos StaticPool para que la base de datos en memoria sobreviva entre los distintos "hilos" 
# que usa FastAPI por detrás cuando simula las peticiones web.
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# @pytest.fixture es como decir: "Oye pytest, cuando una prueba pida 'db_session', 
# ejecuta esta función y dale lo que devuelva (yield)".
@pytest.fixture(scope="function")
def db_session():
    # Crear las tablas nuevas antes de que empiece la prueba
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db # Se "pausa" aquí y le entrega la BD a la prueba
    finally:
        db.close()
        # Borrar todo al terminar la prueba (así la siguiente prueba empieza limpia)
        Base.metadata.drop_all(bind=engine)

# ---------------------------------------------------------
# 2. Cliente de Pruebas (El "Navegador" Falso)
# ---------------------------------------------------------
@pytest.fixture(scope="function")
def client(db_session):
    # Truco de magia: Le decimos a nuestra API (FastAPI) que en lugar de usar 
    # su base de datos normal, use nuestra base de datos de prueba.
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
            
    app.dependency_overrides[get_db] = override_get_db
    
    # Creamos un "TestClient". Con esto podremos simular peticiones a nuestra API
    # sin necesidad de tener el servidor prendido.
    with TestClient(app) as test_client:
        yield test_client
