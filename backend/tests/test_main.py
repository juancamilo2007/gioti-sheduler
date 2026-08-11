import sys
import os

# Agregamos la ruta del backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models import Empleado, Entrega, Semana, Participante

# ---------------------------------------------------------
# PRUEBAS DE LA API (Nuestros Endpoints)
# ---------------------------------------------------------

# Fíjate que le pasamos 'client' como parámetro. ¡Ese es nuestro navegador falso de conftest.py!
def test_read_root(client):
    # 1. Actuar: El cliente hace una petición GET a la ruta "/"
    respuesta = client.get("/")
    
    # 2. Afirmar: 
    # - El status_code 200 significa "OK" en el lenguaje de internet.
    # - El json() es el diccionario que devuelve la API.
    assert respuesta.status_code == 200
    assert respuesta.json() == {"message": "API GIOTI Scheduler Funcional"}

# Para probar el dashboard, necesitamos tanto el 'client' como el 'db_session' para inyectar datos falsos
def test_dashboard_stats_vacio(client):
    # Si la base de datos está vacía, el dashboard debería devolver puros ceros
    respuesta = client.get("/dashboard-stats/")
    
    assert respuesta.status_code == 200
    datos = respuesta.json()
    assert datos["personas_activas"] == 0
    assert datos["entregas_programadas"] == 0
    assert datos["ultima_semana"] == "Ninguno"

def test_dashboard_stats_con_datos(client, db_session):
    # 1. Preparar: Metemos un empleado y una entrega de mentira a la BD
    empleado_falso = Empleado(nombre="Carlos Prueba")
    entrega_falsa = Entrega(fecha="2026-07-31", hora="12:00", servicio="Almuerzo")
    
    db_session.add(empleado_falso)
    db_session.add(entrega_falsa)
    db_session.commit() # Guardamos los cambios
    
    # 2. Actuar: El cliente visita el dashboard
    respuesta = client.get("/dashboard-stats/")
    
    # 3. Afirmar: Ahora debería haber 1 persona y 1 entrega
    assert respuesta.status_code == 200
    datos = respuesta.json()
    assert datos["entregas_programadas"] == 1

# ---------------------------------------------------------
# PRUEBAS CRUD (Crear, Leer, Actualizar, Eliminar)
# ---------------------------------------------------------
def test_crear_y_obtener_entrega(client, db_session):
    emp = Empleado(nombre="Repartidor Test")
    db_session.add(emp)
    db_session.commit()
    
    # POST (Crear)
    payload = {
        "fecha": "2026-07-31",
        "hora": "12:00",
        "servicio": "Almuerzo",
        "participantes": [{"empleado_id": emp.id, "estado": "Asignado"}]
    }
    res_post = client.post("/entregas/", json=payload)
    assert res_post.status_code == 200
    
    # GET (Leer)
    res_get = client.get("/entregas/")
    assert res_get.status_code == 200
    entregas = res_get.json()
    assert len(entregas) == 1
    assert entregas[0]["servicio"] == "Almuerzo"
    assert len(entregas[0]["participantes"]) == 1

def test_actualizar_y_eliminar_entrega(client, db_session):
    # Preparamos una entrega en BD
    entrega = Entrega(fecha="2026-07-31", hora="12:00", servicio="Cena")
    db_session.add(entrega)
    db_session.commit()
    
    # PUT (Actualizar toda la entrega)
    payload = {"fecha": "2026-08-01", "hora": "13:00", "servicio": "Desayuno", "participantes": []}
    res_put = client.put(f"/entregas/{entrega.id}", json=payload)
    assert res_put.status_code == 200
    
    # DELETE (Eliminarla)
    res_del = client.delete(f"/entregas/{entrega.id}")
    assert res_del.status_code == 200
    
    # Verificar que ya no existe
    res_get = client.get("/entregas/")
    assert len(res_get.json()) == 0

def test_actualizar_estados(client, db_session):
    emp = Empleado(nombre="Maria")
    entrega = Entrega(fecha="2026-07-31", hora="12:00", servicio="Cena")
    db_session.add_all([emp, entrega])
    db_session.commit()
    part = Participante(entrega_id=entrega.id, empleado_id=emp.id, estado="Pendiente")
    db_session.add(part)
    db_session.commit()
    
    res1 = client.put(f"/entregas/{entrega.id}/estado", json={"estado": "Completada"})
    assert res1.status_code == 200
    
    res2 = client.put(f"/participantes/{part.id}/estado", json={"estado": "Asistió"})
    assert res2.status_code == 200

def test_obtener_y_eliminar_semanas(client, db_session):
    semana = Semana(fecha_inicio="2026-07-27", fecha_fin="2026-08-02", pdf_path="test.pdf")
    db_session.add(semana)
    db_session.commit()
    
    res_get = client.get("/semanas/")
    assert res_get.status_code == 200
    assert len(res_get.json()) == 1
    
    res_del = client.delete(f"/semanas/{semana.id}")
    assert res_del.status_code == 200

def test_recomendaciones_endpoint(client, db_session):
    semana = Semana(fecha_inicio="2026-07-27", fecha_fin="2026-08-02")
    db_session.add(semana)
    db_session.commit()
    
    # 1. Recomendación con semana válida
    payload = {"semana_id": semana.id, "fecha": "2026-07-31", "hora": "10:00", "cantidad": 1}
    res = client.post("/recomendaciones/", json=payload)
    assert res.status_code == 200
    
    # 2. Recomendación con fecha que no pertenece a la semana (camino alternativo)
    payload_invalida = {"semana_id": semana.id, "fecha": "2026-08-15", "hora": "10:00", "cantidad": 1}
    res_invalida = client.post("/recomendaciones/", json=payload_invalida)
    assert res_invalida.status_code == 200
    assert "No hay turnos cargados" in res_invalida.json()["no_disponibles"][0]["razon"]

# ---------------------------------------------------------
# PRUEBAS DE CAMINOS DE ERROR (Los famosos "Sad Paths" y 404s)
# ---------------------------------------------------------
def test_errores_404_y_400(client):
    # 1. Intentar actualizar o eliminar cosas que NO existen
    assert client.put("/entregas/999", json={"fecha": "2026", "hora": "12", "servicio": "X", "participantes": []}).status_code == 404
    assert client.put("/entregas/999/estado", json={"estado": "X"}).status_code == 404
    assert client.put("/participantes/999/estado", json={"estado": "X"}).status_code == 404
    assert client.delete("/entregas/999").status_code == 404
    assert client.get("/download-pdf/999").status_code == 404
    assert client.delete("/semanas/999").status_code == 404
    
    # 2. Intentar descargar un PDF de una semana que SÍ existe en BD, pero el archivo físico no
    # (Para esto creamos un test rápido)

def test_descargar_pdf_no_existe(client, db_session):
    semana = Semana(fecha_inicio="2026-07-27", fecha_fin="2026-08-02", pdf_path="este_pdf_no_existe_en_disco.pdf")
    db_session.add(semana)
    db_session.commit()
    
    # La semana existe en la base de datos, pero el archivo no, debe dar 404
    res = client.get(f"/download-pdf/{semana.id}")
    assert res.status_code == 404
    
def test_upload_fecha_invalida(client):
    # Intentar subir un PDF enviándole basura en lugar de una fecha válida (YYYY-MM-DD)
    from io import BytesIO
    files = {"file": ("test.pdf", BytesIO(b"fake pdf content"), "application/pdf")}
    data = {"fecha_inicio": "fecha-basura-que-rompe-el-codigo"}
    
    res = client.post("/upload-pdf/", files=files, data=data)
    # Debe saltar nuestro "except ValueError" y devolver error 400
    assert res.status_code == 400
    assert "Formato de fecha inválido" in res.json()["detail"]
