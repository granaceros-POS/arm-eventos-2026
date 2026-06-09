# -*- coding: utf-8 -*-
"""Datos iniciales: 7 líneas estratégicas y 34 eventos reales ARM 2026."""

from utils import db
LINEAS_INICIALES = [
    {"nombre": "Posicionamiento institucional", "presupuesto_asignado": 606000000, "color_hex": "#1a56db", "icono": "🏛️", "orden": 1},
    {"nombre": "Cultura organizacional", "presupuesto_asignado": 334400000, "color_hex": "#057a55", "icono": "🤝", "orden": 2},
    {"nombre": "Divulgación y sector", "presupuesto_asignado": 85000000, "color_hex": "#ff5a1f", "icono": "📣", "orden": 3},
    {"nombre": "Relacionamiento con medios", "presupuesto_asignado": 27000000, "color_hex": "#7e3af2", "icono": "📰", "orden": 4},
    {"nombre": "Eventos emblemáticos", "presupuesto_asignado": 50000000, "color_hex": "#c81e1e", "icono": "⭐", "orden": 5},
    {"nombre": "Impresión y POP", "presupuesto_asignado": 30000000, "color_hex": "#c27803", "icono": "🖨️", "orden": 6},
    {"nombre": "Bolsa flexible (contingencias)", "presupuesto_asignado": 200000000, "color_hex": "#374151", "icono": "🔄", "orden": 7},
]

EVENTOS_INICIALES = [
    {"nombre": "Foro ARM 'Movilidad Regional: Integrando caminos e impulsando el desarrollo'", "linea": "Posicionamiento institucional", "area": "DPPMR + Alianzas + OAC", "responsable_arm": "Laura Salazar", "fecha_evento": "2026-10-08", "hora_inicio": "08:00", "hora_fin": "17:00", "municipio": "Por definir", "aforo_estimado": 100, "presupuesto_estimado": 500000000, "prioridad": "alta", "descripcion": "Foro anual de alto nivel. Diálogo técnico y político entre sector público, privado, academia y organismos multilaterales. Valida hoja de ruta de movilidad integrada.", "objetivo": "Validar con actores estratégicos la hoja de ruta de movilidad integrada y proyectos que transforman el territorio.", "servicios_requeridos": '["espacio_mobiliario","audiovisual","catering","registro","servicios_complementarios"]'},
    {"nombre": "Participación en seminarios externos (Latam Mobility Medellín, Semana Movilidad Sostenible Nación)", "linea": "Posicionamiento institucional", "area": "DPPMR + Alianzas + OAC", "responsable_arm": "Por definir", "presupuesto_estimado": 60000000, "prioridad": "media", "descripcion": "Latam Mobility (Medellín, junio). Semana Movilidad Sostenible (Nación)."},
    {"nombre": "Talento ARM — 2 eventos presenciales intercambio de experiencias", "linea": "Posicionamiento institucional", "area": "DPPMR + Alianzas + OAC", "aforo_estimado": 20, "presupuesto_estimado": 2000000, "prioridad": "baja", "descripcion": "20 pax con estación de café. Dos eventos presenciales de intercambio.", "servicios_requeridos": '["catering"]'},
    {"nombre": "3–5 Mesas técnicas — Carga y Logística", "linea": "Posicionamiento institucional", "area": "DPPMR", "responsable_arm": "Ana Gabriela Rosero", "aforo_estimado": 20, "presupuesto_estimado": 8000000, "prioridad": "media", "descripcion": "Desayuno/almuerzo de trabajo en formato mesa técnica. Diálogo especializado entre actores institucionales y expertos del sector logístico.", "servicios_requeridos": '["catering","espacio_mobiliario","audiovisual"]'},
    {"nombre": "3–5 Mesas técnicas — Infraestructura (accesos y salidas)", "linea": "Posicionamiento institucional", "area": "DPPMR", "responsable_arm": "Iván Cano / Javier Aguillón", "fecha_evento": "2026-07-01", "municipio": "Hotel o Compensar", "aforo_estimado": 20, "presupuesto_estimado": 8000000, "prioridad": "media", "servicios_requeridos": '["catering","espacio_mobiliario","audiovisual"]'},
    {"nombre": "10 eventos Dirección General (desayunos estratégicos + 2 desayunos periodistas)", "linea": "Posicionamiento institucional", "area": "Dirección General", "responsable_arm": "Dirección General / Mailyn Castro", "presupuesto_estimado": 10000000, "prioridad": "alta", "descripcion": "Mayo a diciembre. Desayunos estratégicos y 2 desayunos con periodistas.", "servicios_requeridos": '["catering","espacio_mobiliario"]'},
    {"nombre": "Desayunos Estrategia Relacionamiento con Congresistas electos (3)", "linea": "Posicionamiento institucional", "area": "Dirección General / Oficina Participación", "responsable_arm": "Juan David Villamarín", "fecha_evento": "2026-07-01", "presupuesto_estimado": 4000000, "prioridad": "alta", "descripcion": "3 desayunos. Material impreso.", "servicios_requeridos": '["catering","espacio_mobiliario","material_impreso"]'},
    {"nombre": "4 Mesas de planeación estratégica institucional", "linea": "Posicionamiento institucional", "area": "Planeación Institucional", "responsable_arm": "Julieth Rojas", "presupuesto_estimado": 0, "prioridad": "alta", "descripcion": "Desayunos o almuerzos o refrigerios. 4 mesas de planeación.", "servicios_requeridos": '["catering"]'},
    {"nombre": "Actividades de Participación Ciudadana", "linea": "Posicionamiento institucional", "area": "Dirección General / Oficina Participación", "responsable_arm": "Juan David Villamarín", "presupuesto_estimado": 6000000, "prioridad": "media"},
    {"nombre": "Día del Servidor Público", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-06-27", "prioridad": "media", "descripcion": "Artículo 2.2.15.1 del Decreto 1083 de 2015."},
    {"nombre": "Semana de SGSST — Seguridad y Salud en el Trabajo", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-04-28", "municipio": "Instalaciones ARM", "prioridad": "media", "descripcion": "28 y 29 de abril. Semana de la seguridad en el trabajo."},
    {"nombre": "Día de la Familia ARM", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-09-25", "prioridad": "media"},
    {"nombre": "Halloween ARM — Día del Niño", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-10-30", "municipio": "Instalaciones ARM", "prioridad": "baja"},
    {"nombre": "Cierre de Gestión ARM", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-12-04", "prioridad": "alta"},
    {"nombre": "Vacaciones Recreativas", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-12-07", "descripcion": "7 al 11 de diciembre.", "prioridad": "media"},
    {"nombre": "Novenas ARM", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "municipio": "Instalaciones ARM", "descripcion": "Comida. Del 16 al 18 y del 21 al 24 de diciembre.", "prioridad": "media", "servicios_requeridos": '["catering"]'},
    {"nombre": "Cumpleaños ARM", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "fecha_evento": "2026-08-14", "descripcion": "Torta. Fecha según Acuerdo 7/2024.", "prioridad": "media", "servicios_requeridos": '["catering"]'},
    {"nombre": "Regalos niños menores de 13 años — Navidad", "linea": "Cultura organizacional", "area": "Dirección Corporativa / Talento Humano", "responsable_arm": "Diana Albarracín", "prioridad": "media", "descripcion": "Regalos de navidad de diciembre."},
    {"nombre": "3 Mesas de capacitación general ARM", "linea": "Cultura organizacional", "area": "Dirección Corporativa", "responsable_arm": "Diana Albarracín", "prioridad": "media", "descripcion": "Desayunos o almuerzos o refrigerios.", "servicios_requeridos": '["catering"]'},
    {"nombre": "14 Puntos Seguro Regional Autosur", "linea": "Divulgación y sector", "area": "DOM", "responsable_arm": "David Miller / Felipe Restrepo", "municipio": "Varias locaciones — Autopista Sur", "aforo_estimado": 30, "presupuesto_estimado": 35000000, "prioridad": "alta", "descripcion": "Jornadas de sensibilización sobre seguridad vial en la Autopista Sur, en articulación con entidades del sector.", "servicios_requeridos": '["carpa","pendones","sonido","material_pop","catering"]'},
    {"nombre": "Autoridad de transporte — 9 mesas técnicas con transportadores", "linea": "Divulgación y sector", "area": "DOM", "responsable_arm": "Angie Rincón", "presupuesto_estimado": 10800000, "prioridad": "alta", "descripcion": "1 por bimestre. Catering.", "servicios_requeridos": '["catering"]'},
    {"nombre": "Autoridad de transporte — Día del Transportador (Virgen del Carmen)", "linea": "Divulgación y sector", "area": "DOM + OAC", "responsable_arm": "María Angélica Bejarano", "fecha_evento": "2026-07-16", "municipio": "Soacha", "presupuesto_estimado": 20000000, "prioridad": "alta", "descripcion": "Feria de servicios, misa, lechona.", "servicios_requeridos": '["catering","sonido","material_pop"]'},
    {"nombre": "Día Mundial de la Bicicleta", "linea": "Divulgación y sector", "area": "DPPMR", "responsable_arm": "Laura Salazar", "fecha_evento": "2026-06-03", "presupuesto_estimado": 2000000, "prioridad": "media", "descripcion": "Reconocido por la ONU. Entrega de elementos de seguridad vial para ciclistas en punto estratégico.", "servicios_requeridos": '["material_pop","carpa"]'},
    {"nombre": "Semana de la Bici Bogotá (septiembre)", "linea": "Divulgación y sector", "area": "DPPMR", "presupuesto_estimado": 2000000, "prioridad": "media", "descripcion": "Proponer sesión sobre bici a nivel regional (conversatorio)."},
    {"nombre": "Semana de la Seguridad Vial (octubre)", "linea": "Divulgación y sector", "area": "DPPMR", "presupuesto_estimado": 2000000, "prioridad": "alta"},
    {"nombre": "Día del Peatón Bogotá", "linea": "Divulgación y sector", "area": "DPPMR", "fecha_evento": "2026-11-25", "presupuesto_estimado": 2000000, "prioridad": "media", "descripcion": "Paraguas y prácticas de seguridad en estaciones TMSA de Soacha.", "servicios_requeridos": '["material_pop","carpa"]'},
    {"nombre": "Día Mundial sin Carro", "linea": "Divulgación y sector", "area": "DPPMR", "fecha_evento": "2026-09-22", "presupuesto_estimado": 1000000, "prioridad": "media", "descripcion": "Jornada global. Invitación a dejar el vehículo privado y usar modos sostenibles."},
    {"nombre": "Lanzamiento Liga de la Seguridad Vial Regional", "linea": "Divulgación y sector", "area": "DOM", "responsable_arm": "Mailyn Castro / Felipe Restrepo", "fecha_evento": "2026-04-30", "hora_inicio": "07:00", "presupuesto_estimado": 5000000, "prioridad": "alta", "descripcion": "Presentación oficial de los personajes de la Liga de Seguridad Vial ante directivos de cada entidad.", "servicios_requeridos": '["espacio_mobiliario","sonido","audiovisual","catering"]'},
    {"nombre": "Rueda de prensa Plan Éxodo-Retorno — Junio/Julio", "linea": "Relacionamiento con medios", "area": "DOM y OAC", "responsable_arm": "Mailyn Castro / Felipe Restrepo", "presupuesto_estimado": 2500000, "prioridad": "alta", "tipo_actividad": "rueda_prensa"},
    {"nombre": "Rueda de prensa Plan Éxodo — Semana de receso octubre", "linea": "Relacionamiento con medios", "area": "DOM y OAC", "responsable_arm": "Mailyn Castro / Felipe Restrepo", "presupuesto_estimado": 2500000, "prioridad": "alta", "tipo_actividad": "rueda_prensa"},
    {"nombre": "Rueda de prensa Plan Éxodo — Diciembre", "linea": "Relacionamiento con medios", "area": "DOM y OAC", "responsable_arm": "Mailyn Castro / Felipe Restrepo", "presupuesto_estimado": 2500000, "prioridad": "alta", "tipo_actividad": "rueda_prensa"},
    {"nombre": "Rendición de Cuentas ARM", "linea": "Eventos emblemáticos", "area": "Dirección General / Oficina Participación y Planeación", "responsable_arm": "Julieth Rojas / Juan David Villamarín", "fecha_evento": "2026-11-01", "municipio": "Soacha", "aforo_estimado": 100, "presupuesto_estimado": 50000000, "prioridad": "alta", "descripcion": "Rendición de cuentas anual ARM.", "servicios_requeridos": '["espacio_mobiliario","audiovisual","catering","registro","servicios_complementarios"]'},
    {"nombre": "POP Funcionamiento — Dirección Corporativa", "linea": "Impresión y POP", "area": "Dirección Corporativa", "prioridad": "baja", "tipo_actividad": "material_pop"},
    {"nombre": "POP Inversión — Pendones, pasacalles, backings", "linea": "Impresión y POP", "area": "DPPMR / DOM", "presupuesto_estimado": 15000000, "prioridad": "media", "tipo_actividad": "material_pop"},
]

ITEMS_LANZAMIENTO_LIGA = [
    {"categoria": "logistica", "nombre": "Micrófonos", "cantidad": 4, "especificaciones": "Para 100 personas", "proveedor": "Operador"},
    {"categoria": "logistica", "nombre": "Caja de prensa", "cantidad": 1, "especificaciones": "20 canales", "proveedor": "Operador"},
    {"categoria": "audiovisual", "nombre": "Pantalla LED", "cantidad": 1, "especificaciones": "3x2 mts", "proveedor": "Operador"},
    {"categoria": "audiovisual", "nombre": "Streaming", "cantidad": 1, "especificaciones": "2 cámaras", "proveedor": "Operador"},
    {"categoria": "talento_humano", "nombre": "Maestro de ceremonia", "cantidad": 1, "especificaciones": "Perfil institucional", "proveedor": "ARM", "costo_unitario": 0},
    {"categoria": "talento_humano", "nombre": "Registro fotográfico", "cantidad": 1, "especificaciones": "Profesional", "proveedor": "ARM", "costo_unitario": 0},
    {"categoria": "alimentacion", "nombre": "Estación de café", "cantidad": 1, "especificaciones": "Tipo ejecutivo", "proveedor": "Operador"},
]


def inicializar_datos() -> bool:
    """Carga líneas y eventos si la tabla lineas está vacía."""
    if db.contar_lineas() > 0:
        return False

    linea_map = {}
    for ln in LINEAS_INICIALES:
        row = db.insert_linea(ln)
        linea_map[ln["nombre"]] = row["id"]

    for ev_tpl in EVENTOS_INICIALES:
        ev_data = dict(ev_tpl)
        linea_nombre = ev_data.pop("linea")
        ev_data["linea_id"] = linea_map.get(linea_nombre)
        ev_data.setdefault("estado", "borrador")
        ev_data.setdefault("tipo_actividad", "evento_institucional")
        ev_data.setdefault("servicios_requeridos", "[]")
        ev = db.insert_evento(ev_data)

        if "Lanzamiento Liga" in ev.get("nombre", ""):
            for i, item in enumerate(ITEMS_LANZAMIENTO_LIGA):
                db.insert_item({**item, "evento_id": ev["id"], "orden": i, "costo_unitario": item.get("costo_unitario", 0)})

    db.registrar_auditoria(None, None, "seed", "Datos iniciales cargados (34 eventos, 7 líneas)")
    return True
