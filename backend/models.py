from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Empleado(Base):
    __tablename__ = "empleados"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True)

class Semana(Base):
    __tablename__ = "semanas"
    id = Column(Integer, primary_key=True, index=True)
    fecha_inicio = Column(String)
    fecha_fin = Column(String)
    pdf_path = Column(String)

class Turno(Base):
    __tablename__ = "turnos"
    id = Column(Integer, primary_key=True, index=True)
    empleado_id = Column(Integer, ForeignKey("empleados.id"))
    semana_id = Column(Integer, ForeignKey("semanas.id"))
    lunes = Column(String)
    martes = Column(String)
    miercoles = Column(String)
    jueves = Column(String)
    viernes = Column(String)
    sabado = Column(String)
    domingo = Column(String)

class Entrega(Base):
    __tablename__ = "entregas"
    id = Column(Integer, primary_key=True, index=True)
    fecha = Column(String)
    hora = Column(String)
    servicio = Column(String)
    estado = Column(String, default="Pendiente")

class Participante(Base):
    __tablename__ = "participantes"
    id = Column(Integer, primary_key=True, index=True)
    entrega_id = Column(Integer, ForeignKey("entregas.id"))
    empleado_id = Column(Integer, ForeignKey("empleados.id"))
    estado = Column(String)

class Correo(Base):
    __tablename__ = "correos"
    id = Column(Integer, primary_key=True, index=True)
    fecha = Column(String)
    contenido = Column(String)
