 SISTEMA DE GESTIÓN DE EVENTOS ARM
## Prompt para Claude Code — pegar completo y ejecutar sin interrupciones

---

## CONTEXTO DEL PROYECTO

Construye un sistema web completo de gestión de eventos para la **Agencia Regional de Movilidad (ARM)**, entidad pública colombiana. El sistema controla la planeación, cotización, seguimiento documental y presupuestal de todos los eventos anuales operados por un **operador logístico externo** bajo contrato por $1.361.000.000.

El sistema debe cubrir el flujo completo de 10 etapas (desde la solicitud hasta el pago), generar los 6 documentos formales en PDF (requeridos por auditoría de Control Interno y Contraloría), y controlar en tiempo real cuánto presupuesto se ha comprometido por línea estratégica.

**Principio de diseño:** construye la solución completa de una sola vez. Si necesitas tomar una decisión de diseño no especificada en este prompt, tómala tú directamente y documéntala con un comentario en el código. No hagas preguntas intermedias.

---

## STACK TECNOLÓGICO

| Componente | Tecnología | Motivo |
|---|---|---|
| UI y backend | Python 3.11 + Streamlit | Ágil, ya conocido por el equipo |
| Base de datos | Supabase (PostgreSQL) — `supabase-py` | Gratuito permanente, multi-usuario |
| PDFs | ReportLab | Python puro, sin dependencias externas |
| Gráficos | Plotly | Integra con Streamlit sin config extra |
| Tablas editables | st.data_editor (Streamlit nativo) | Sin librerías extra |
| Deploy | Streamlit Community Cloud + GitHub | Gratuito permanente |

> **Nota Supabase free tier:** El proyecto se pausa si hay 7 días sin actividad. Al primer request, se reactiva (puede tardar hasta 30 segundos la primera vez). Para un equipo que lo usa regularmente no es un problema. La app debe manejar esto con `st.spinner("Conectando con la base de datos...")` al inicio.

---

## ESTRUCTURA DE ARCHIVOS

Crea el proyecto con esta estructura exacta:

```
eventos-arm/
├── app.py                          # Dashboard principal de presupuesto
├── pages/
│   ├── 1_Eventos.py                # Lista, filtros y CRUD de eventos
│   ├── 2_Detalle_Evento.py         # Ítems, flujo 10 etapas, documentos
│   ├── 3_Comparativo.py            # Cuadro comparativo de cotizaciones
│   ├── 4_Documentos.py             # Centro de descarga de PDFs
│   └── 5_Resumen.py                # Reportes, gráficos, exportar Excel
├── utils/
│   ├── db.py                       # Conexión y CRUD Supabase
│   ├── calculos.py                 # Reglas de costeo (intermediación + IVA)
│   ├── pdf_arm.py                  # Los 6 documentos PDF en ReportLab
│   └── seed.py                     # Datos iniciales: líneas + 30 eventos reales
├── .streamlit/
│   ├── config.toml                 # Tema visual institucional
│   └── secrets.toml.example        # Plantilla (NO subir secrets.toml al repo)
├── requirements.txt
├── README.md
└── .gitignore
```

---

## BASE DE DATOS — SQL PARA SUPABASE

Ejecuta este SQL completo en el **SQL Editor** de Supabase para crear todas las tablas:

```sql
-- =============================================
-- SISTEMA DE GESTIÓN DE EVENTOS ARM
-- Ejecutar completo en Supabase SQL Editor
-- =============================================

-- Parámetros globales del contrato (fila única, editable desde la app)
CREATE TABLE parametros (
    id SERIAL PRIMARY KEY,
    presupuesto_total NUMERIC DEFAULT 1361000000,
    pct_intermediacion NUMERIC DEFAULT 10.0,
    pct_iva NUMERIC DEFAULT 19.0,
    nombre_entidad TEXT DEFAULT 'Agencia Regional de Movilidad',
    sigla_entidad TEXT DEFAULT 'ARM',
    codigo_contrato TEXT DEFAULT 'ARM-OPE-2026',
    nombre_operador TEXT DEFAULT 'Operador Logístico',
    edit_pin TEXT DEFAULT '2026',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
INSERT INTO parametros DEFAULT VALUES;

-- Líneas estratégicas
CREATE TABLE lineas (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    presupuesto_asignado NUMERIC DEFAULT 0,
    color_hex TEXT DEFAULT '#374151',
    icono TEXT DEFAULT '📋',
    orden INT DEFAULT 0,
    activa BOOLEAN DEFAULT TRUE
);

-- Secuencia para código de evento (ARM-OPE-2026-001, 002, ...)
CREATE SEQUENCE IF NOT EXISTS evento_seq START 1;

-- Eventos
CREATE TABLE eventos (
    id SERIAL PRIMARY KEY,
    codigo TEXT UNIQUE,
    nombre TEXT NOT NULL,
    linea_id INT REFERENCES lineas(id),
    area TEXT,
    dependencia_solicitante TEXT,
    responsable_arm TEXT,
    cargo_responsable TEXT,
    correo_responsable TEXT,
    telefono_responsable TEXT,
    tipo_actividad TEXT DEFAULT 'evento_institucional',
    descripcion TEXT,
    objetivo TEXT,
    fecha_evento DATE,
    hora_inicio TEXT DEFAULT '08:00',
    hora_fin TEXT DEFAULT '17:00',
    municipio TEXT DEFAULT 'Por definir',
    direccion TEXT,
    modalidad TEXT DEFAULT 'presencial',
    aforo_estimado INT DEFAULT 0,
    perfil_asistentes TEXT,
    invitados_especiales TEXT,
    servicios_requeridos TEXT DEFAULT '[]',
    notas_facturacion TEXT,
    presupuesto_estimado NUMERIC DEFAULT 0,
    estado TEXT DEFAULT 'borrador',
    prioridad TEXT DEFAULT 'media',
    disponible BOOLEAN DEFAULT TRUE,
    numero_radicado TEXT,
    fecha_radicado DATE,
    valor_pagado NUMERIC DEFAULT 0,
    fecha_pago DATE,
    referencia_pago TEXT,
    fecha_creacion TIMESTAMPTZ DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ DEFAULT NOW()
);

-- Autogenerar código ARM-OPE-2026-XXX al insertar
CREATE OR REPLACE FUNCTION fn_generar_codigo()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.codigo IS NULL THEN
        NEW.codigo := 'ARM-OPE-2026-' || LPAD(nextval('evento_seq')::TEXT, 3, '0');
    END IF;
    NEW.fecha_actualizacion := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_codigo_evento
BEFORE INSERT ON eventos
FOR EACH ROW EXECUTE FUNCTION fn_generar_codigo();

CREATE OR REPLACE FUNCTION fn_actualizar_ts()
RETURNS TRIGGER AS $$
BEGIN
    NEW.fecha_actualizacion := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tg_ts_evento
BEFORE UPDATE ON eventos
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_ts();

-- Ítems de cada evento (lo que le pedimos al operador)
CREATE TABLE items (
    id SERIAL PRIMARY KEY,
    evento_id INT REFERENCES eventos(id) ON DELETE CASCADE,
    categoria TEXT DEFAULT 'logistica',
    nombre TEXT NOT NULL,
    cantidad INT DEFAULT 1,
    costo_unitario NUMERIC DEFAULT 0,
    especificaciones TEXT,
    proveedor TEXT DEFAULT 'Operador',
    observaciones TEXT,
    disponible BOOLEAN DEFAULT TRUE,
    orden INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cotizaciones (hasta 3 por evento para el comparativo)
CREATE TABLE cotizaciones (
    id SERIAL PRIMARY KEY,
    evento_id INT REFERENCES eventos(id) ON DELETE CASCADE,
    numero INT DEFAULT 1,
    proveedor_nombre TEXT,
    nit TEXT,
    contacto TEXT,
    telefono_contacto TEXT,
    fecha_cotizacion DATE,
    vigencia_dias INT DEFAULT 30,
    items_json JSONB DEFAULT '[]',
    total NUMERIC DEFAULT 0,
    recomendado BOOLEAN DEFAULT FALSE,
    justificacion TEXT,
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Etapas del flujo (10 por evento, se crean automáticamente)
CREATE TABLE etapas (
    id SERIAL PRIMARY KEY,
    evento_id INT REFERENCES eventos(id) ON DELETE CASCADE,
    numero INT NOT NULL,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    estado TEXT DEFAULT 'pendiente',
    fecha_inicio TIMESTAMPTZ,
    fecha_completado TIMESTAMPTZ,
    responsable TEXT,
    observaciones TEXT,
    dato_extra TEXT,
    documento_generado BOOLEAN DEFAULT FALSE,
    UNIQUE(evento_id, numero)
);

-- Evidencias del evento
CREATE TABLE evidencias (
    id SERIAL PRIMARY KEY,
    evento_id INT REFERENCES eventos(id) ON DELETE CASCADE,
    tipo TEXT DEFAULT 'foto',
    descripcion TEXT,
    url TEXT,
    nombre_archivo TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log de auditoría
CREATE TABLE auditoria (
    id SERIAL PRIMARY KEY,
    evento_id INT,
    codigo_evento TEXT,
    accion TEXT,
    detalle TEXT,
    usuario TEXT DEFAULT 'ARM',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## DATOS INICIALES — utils/seed.py

La función `inicializar_datos()` se llama una sola vez (verificar que la tabla `lineas` esté vacía antes de ejecutar).

```python
LINEAS_INICIALES = [
    {"nombre": "Posicionamiento institucional",   "presupuesto_asignado": 606000000,  "color_hex": "#1a56db", "icono": "🏛️", "orden": 1},
    {"nombre": "Cultura organizacional",           "presupuesto_asignado": 334400000, "color_hex": "#057a55", "icono": "🤝", "orden": 2},
    {"nombre": "Divulgación y sector",             "presupuesto_asignado": 85000000,  "color_hex": "#ff5a1f", "icono": "📣", "orden": 3},
    {"nombre": "Relacionamiento con medios",       "presupuesto_asignado": 27000000,  "color_hex": "#7e3af2", "icono": "📰", "orden": 4},
    {"nombre": "Eventos emblemáticos",             "presupuesto_asignado": 50000000,  "color_hex": "#c81e1e", "icono": "⭐", "orden": 5},
    {"nombre": "Impresión y POP",                  "presupuesto_asignado": 30000000,  "color_hex": "#c27803", "icono": "🖨️", "orden": 6},
    {"nombre": "Bolsa flexible (contingencias)",   "presupuesto_asignado": 200000000, "color_hex": "#374151", "icono": "🔄", "orden": 7},
]

EVENTOS_INICIALES = [
    # ── POSICIONAMIENTO INSTITUCIONAL ──────────────────────────────────────────
    {
        "nombre": "Foro ARM 'Movilidad Regional: Integrando caminos e impulsando el desarrollo'",
        "linea": "Posicionamiento institucional",
        "area": "DPPMR + Alianzas + OAC",
        "responsable_arm": "Laura Salazar",
        "fecha_evento": "2026-10-08",
        "hora_inicio": "08:00", "hora_fin": "17:00",
        "municipio": "Por definir",
        "aforo_estimado": 100,
        "presupuesto_estimado": 500000000,
        "prioridad": "alta",
        "descripcion": "Foro anual de alto nivel. Diálogo técnico y político entre sector público, privado, academia y organismos multilaterales. Valida hoja de ruta de movilidad integrada.",
        "objetivo": "Validar con actores estratégicos la hoja de ruta de movilidad integrada y proyectos que transforman el territorio.",
        "servicios_requeridos": '["espacio_mobiliario","audiovisual","catering","registro","servicios_complementarios"]',
    },
    {
        "nombre": "Participación en seminarios externos (Latam Mobility Medellín, Semana Movilidad Sostenible Nación)",
        "linea": "Posicionamiento institucional",
        "area": "DPPMR + Alianzas + OAC",
        "responsable_arm": "Por definir",
        "presupuesto_estimado": 60000000,
        "prioridad": "media",
        "descripcion": "Latam Mobility (Medellín, junio). Semana Movilidad Sostenible (Nación).",
    },
    {
        "nombre": "Talento ARM — 2 eventos presenciales intercambio de experiencias",
        "linea": "Posicionamiento institucional",
        "area": "DPPMR + Alianzas + OAC",
        "aforo_estimado": 20,
        "presupuesto_estimado": 2000000,
        "prioridad": "baja",
        "descripcion": "20 pax con estación de café. Dos eventos presenciales de intercambio.",
        "servicios_requeridos": '["catering"]',
    },
    {
        "nombre": "3–5 Mesas técnicas — Carga y Logística",
        "linea": "Posicionamiento institucional",
        "area": "DPPMR",
        "responsable_arm": "Ana Gabriela Rosero",
        "aforo_estimado": 20,
        "presupuesto_estimado": 8000000,
        "prioridad": "media",
        "descripcion": "Desayuno/almuerzo de trabajo en formato mesa técnica. Diálogo especializado entre actores institucionales y expertos del sector logístico.",
        "servicios_requeridos": '["catering","espacio_mobiliario","audiovisual"]',
    },
    {
        "nombre": "3–5 Mesas técnicas — Infraestructura (accesos y salidas)",
        "linea": "Posicionamiento institucional",
        "area": "DPPMR",
        "responsable_arm": "Iván Cano / Javier Aguillón",
        "fecha_evento": "2026-07-01",
        "municipio": "Hotel o Compensar",
        "aforo_estimado": 20,
        "presupuesto_estimado": 8000000,
        "prioridad": "media",
        "servicios_requeridos": '["catering","espacio_mobiliario","audiovisual"]',
    },
    {
        "nombre": "10 eventos Dirección General (desayunos estratégicos + 2 desayunos periodistas)",
        "linea": "Posicionamiento institucional",
        "area": "Dirección General",
        "responsable_arm": "Dirección General / Mailyn Castro",
        "presupuesto_estimado": 10000000,
        "prioridad": "alta",
        "descripcion": "Mayo a diciembre. Desayunos estratégicos y 2 desayunos con periodistas.",
        "servicios_requeridos": '["catering","espacio_mobiliario"]',
    },
    {
        "nombre": "Desayunos Estrategia Relacionamiento con Congresistas electos (3)",
        "linea": "Posicionamiento institucional",
        "area": "Dirección General / Oficina Participación",
        "responsable_arm": "Juan David Villamarín",
        "fecha_evento": "2026-07-01",
        "presupuesto_estimado": 4000000,
        "prioridad": "alta",
        "descripcion": "3 desayunos. Material impreso.",
        "servicios_requeridos": '["catering","espacio_mobiliario","material_impreso"]',
    },
    {
        "nombre": "4 Mesas de planeación estratégica institucional",
        "linea": "Posicionamiento institucional",
        "area": "Planeación Institucional",
        "responsable_arm": "Julieth Rojas",
        "presupuesto_estimado": 0,
        "prioridad": "alta",
        "descripcion": "Desayunos o almuerzos o refrigerios. 4 mesas de planeación.",
        "servicios_requeridos": '["catering"]',
    },
    {
        "nombre": "Actividades de Participación Ciudadana",
        "linea": "Posicionamiento institucional",
        "area": "Dirección General / Oficina Participación",
        "responsable_arm": "Juan David Villamarín",
        "presupuesto_estimado": 6000000,
        "prioridad": "media",
    },

    # ── CULTURA ORGANIZACIONAL ────────────────────────────────────────────────
    {
        "nombre": "Día del Servidor Público",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-06-27",
        "prioridad": "media",
        "descripcion": "Artículo 2.2.15.1 del Decreto 1083 de 2015.",
    },
    {
        "nombre": "Semana de SGSST — Seguridad y Salud en el Trabajo",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-04-28",
        "municipio": "Instalaciones ARM",
        "prioridad": "media",
        "descripcion": "28 y 29 de abril. Semana de la seguridad en el trabajo.",
    },
    {
        "nombre": "Día de la Familia ARM",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-09-25",
        "prioridad": "media",
    },
    {
        "nombre": "Halloween ARM — Día del Niño",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-10-30",
        "municipio": "Instalaciones ARM",
        "prioridad": "baja",
    },
    {
        "nombre": "Cierre de Gestión ARM",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-12-04",
        "prioridad": "alta",
    },
    {
        "nombre": "Vacaciones Recreativas",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-12-07",
        "descripcion": "7 al 11 de diciembre.",
        "prioridad": "media",
    },
    {
        "nombre": "Novenas ARM",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "municipio": "Instalaciones ARM",
        "descripcion": "Comida. Del 16 al 18 y del 21 al 24 de diciembre.",
        "prioridad": "media",
        "servicios_requeridos": '["catering"]',
    },
    {
        "nombre": "Cumpleaños ARM",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "fecha_evento": "2026-08-14",
        "descripcion": "Torta. Fecha según Acuerdo 7/2024.",
        "prioridad": "media",
        "servicios_requeridos": '["catering"]',
    },
    {
        "nombre": "Regalos niños menores de 13 años — Navidad",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa / Talento Humano",
        "responsable_arm": "Diana Albarracín",
        "prioridad": "media",
        "descripcion": "Regalos de navidad de diciembre.",
    },
    {
        "nombre": "3 Mesas de capacitación general ARM",
        "linea": "Cultura organizacional",
        "area": "Dirección Corporativa",
        "responsable_arm": "Diana Albarracín",
        "prioridad": "media",
        "descripcion": "Desayunos o almuerzos o refrigerios.",
        "servicios_requeridos": '["catering"]',
    },

    # ── DIVULGACIÓN Y SECTOR ──────────────────────────────────────────────────
    {
        "nombre": "14 Puntos Seguro Regional Autosur",
        "linea": "Divulgación y sector",
        "area": "DOM",
        "responsable_arm": "David Miller / Felipe Restrepo",
        "municipio": "Varias locaciones — Autopista Sur",
        "aforo_estimado": 30,
        "presupuesto_estimado": 35000000,
        "prioridad": "alta",
        "descripcion": "Jornadas de sensibilización sobre seguridad vial en la Autopista Sur, en articulación con entidades del sector.",
        "servicios_requeridos": '["carpa","pendones","sonido","material_pop","catering"]',
    },
    {
        "nombre": "Autoridad de transporte — 9 mesas técnicas con transportadores",
        "linea": "Divulgación y sector",
        "area": "DOM",
        "responsable_arm": "Angie Rincón",
        "presupuesto_estimado": 10800000,
        "prioridad": "alta",
        "descripcion": "1 por bimestre. Catering.",
        "servicios_requeridos": '["catering"]',
    },
    {
        "nombre": "Autoridad de transporte — Día del Transportador (Virgen del Carmen)",
        "linea": "Divulgación y sector",
        "area": "DOM + OAC",
        "responsable_arm": "María Angélica Bejarano",
        "fecha_evento": "2026-07-16",
        "municipio": "Soacha",
        "presupuesto_estimado": 20000000,
        "prioridad": "alta",
        "descripcion": "Feria de servicios, misa, lechona.",
        "servicios_requeridos": '["catering","sonido","material_pop"]',
    },
    {
        "nombre": "Día Mundial de la Bicicleta",
        "linea": "Divulgación y sector",
        "area": "DPPMR",
        "responsable_arm": "Laura Salazar",
        "fecha_evento": "2026-06-03",
        "presupuesto_estimado": 2000000,
        "prioridad": "media",
        "descripcion": "Reconocido por la ONU. Entrega de elementos de seguridad vial para ciclistas en punto estratégico.",
        "servicios_requeridos": '["material_pop","carpa"]',
    },
    {
        "nombre": "Semana de la Bici Bogotá (septiembre)",
        "linea": "Divulgación y sector",
        "area": "DPPMR",
        "presupuesto_estimado": 2000000,
        "prioridad": "media",
        "descripcion": "Proponer sesión sobre bici a nivel regional (conversatorio).",
    },
    {
        "nombre": "Semana de la Seguridad Vial (octubre)",
        "linea": "Divulgación y sector",
        "area": "DPPMR",
        "presupuesto_estimado": 2000000,
        "prioridad": "alta",
    },
    {
        "nombre": "Día del Peatón Bogotá",
        "linea": "Divulgación y sector",
        "area": "DPPMR",
        "fecha_evento": "2026-11-25",
        "presupuesto_estimado": 2000000,
        "prioridad": "media",
        "descripcion": "Paraguas y prácticas de seguridad en estaciones TMSA de Soacha.",
        "servicios_requeridos": '["material_pop","carpa"]',
    },
    {
        "nombre": "Día Mundial sin Carro",
        "linea": "Divulgación y sector",
        "area": "DPPMR",
        "fecha_evento": "2026-09-22",
        "presupuesto_estimado": 1000000,
        "prioridad": "media",
        "descripcion": "Jornada global. Invitación a dejar el vehículo privado y usar modos sostenibles.",
    },
    {
        "nombre": "Lanzamiento Liga de la Seguridad Vial Regional",
        "linea": "Divulgación y sector",
        "area": "DOM",
        "responsable_arm": "Mailyn Castro / Felipe Restrepo",
        "fecha_evento": "2026-04-30",
        "hora_inicio": "07:00",
        "presupuesto_estimado": 5000000,
        "prioridad": "alta",
        "descripcion": "Presentación oficial de los personajes de la Liga de Seguridad Vial ante directivos de cada entidad.",
        "servicios_requeridos": '["espacio_mobiliario","sonido","audiovisual","catering"]',
    },

    # ── RELACIONAMIENTO CON MEDIOS ────────────────────────────────────────────
    {
        "nombre": "Rueda de prensa Plan Éxodo-Retorno — Junio/Julio",
        "linea": "Relacionamiento con medios",
        "area": "DOM y OAC",
        "responsable_arm": "Mailyn Castro / Felipe Restrepo",
        "presupuesto_estimado": 2500000,
        "prioridad": "alta",
        "tipo_actividad": "rueda_prensa",
    },
    {
        "nombre": "Rueda de prensa Plan Éxodo — Semana de receso octubre",
        "linea": "Relacionamiento con medios",
        "area": "DOM y OAC",
        "responsable_arm": "Mailyn Castro / Felipe Restrepo",
        "presupuesto_estimado": 2500000,
        "prioridad": "alta",
        "tipo_actividad": "rueda_prensa",
    },
    {
        "nombre": "Rueda de prensa Plan Éxodo — Diciembre",
        "linea": "Relacionamiento con medios",
        "area": "DOM y OAC",
        "responsable_arm": "Mailyn Castro / Felipe Restrepo",
        "presupuesto_estimado": 2500000,
        "prioridad": "alta",
        "tipo_actividad": "rueda_prensa",
    },

    # ── EVENTOS EMBLEMÁTICOS ──────────────────────────────────────────────────
    {
        "nombre": "Rendición de Cuentas ARM",
        "linea": "Eventos emblemáticos",
        "area": "Dirección General / Oficina Participación y Planeación",
        "responsable_arm": "Julieth Rojas / Juan David Villamarín",
        "fecha_evento": "2026-11-01",
        "municipio": "Soacha",
        "aforo_estimado": 100,
        "presupuesto_estimado": 50000000,
        "prioridad": "alta",
        "descripcion": "Rendición de cuentas anual ARM.",
        "servicios_requeridos": '["espacio_mobiliario","audiovisual","catering","registro","servicios_complementarios"]',
    },

    # ── IMPRESIÓN Y POP ───────────────────────────────────────────────────────
    {
        "nombre": "POP Funcionamiento — Dirección Corporativa",
        "linea": "Impresión y POP",
        "area": "Dirección Corporativa",
        "prioridad": "baja",
        "tipo_actividad": "material_pop",
    },
    {
        "nombre": "POP Inversión — Pendones, pasacalles, backings",
        "linea": "Impresión y POP",
        "area": "DPPMR / DOM",
        "presupuesto_estimado": 15000000,
        "prioridad": "media",
        "tipo_actividad": "material_pop",
    },
]
```

También carga los ítems del evento **Lanzamiento Liga de la Seguridad Vial** (que están en la hoja "Lanzamiento Liga" del Excel original):
```python
ITEMS_LANZAMIENTO_LIGA = [
    {"categoria": "logistica",       "nombre": "Micrófonos",            "cantidad": 4, "especificaciones": "Para 100 personas",   "proveedor": "Operador"},
    {"categoria": "logistica",       "nombre": "Caja de prensa",        "cantidad": 1, "especificaciones": "20 canales",           "proveedor": "Operador"},
    {"categoria": "audiovisual",     "nombre": "Pantalla LED",          "cantidad": 1, "especificaciones": "3x2 mts",              "proveedor": "Operador"},
    {"categoria": "audiovisual",     "nombre": "Streaming",             "cantidad": 1, "especificaciones": "2 cámaras",            "proveedor": "Operador"},
    {"categoria": "talento_humano",  "nombre": "Maestro de ceremonia",  "cantidad": 1, "especificaciones": "Perfil institucional", "proveedor": "ARM",      "costo_unitario": 0},
    {"categoria": "talento_humano",  "nombre": "Registro fotográfico",  "cantidad": 1, "especificaciones": "Profesional",          "proveedor": "ARM",      "costo_unitario": 0},
    {"categoria": "alimentacion",    "nombre": "Estación de café",      "cantidad": 1, "especificaciones": "Tipo ejecutivo",        "proveedor": "Operador"},
]
```

---

## REGLAS DE CÁLCULO — utils/calculos.py

```python
def calcular_costo_evento(subtotal_items: float, pct_intermediacion: float, pct_iva: float) -> dict:
    """
    Fórmula de costeo del operador logístico ARM.
    Orden exacto de la cotización:

    1. subtotal_items    = suma de (cantidad × costo_unitario) por cada ítem
    2. intermediacion    = subtotal_items × (pct_intermediacion / 100)
    3. base_iva          = subtotal_items + intermediacion
    4. iva               = base_iva × (pct_iva / 100)
    5. total_con_iva     = base_iva + iva

    El total_con_iva es lo que consume del presupuesto de $1.361.000.000.
    El presupuesto total ya incluye IVA (es el valor del contrato, no la base).
    """
    intermediacion = subtotal_items * (pct_intermediacion / 100)
    base_iva = subtotal_items + intermediacion
    iva = base_iva * (pct_iva / 100)
    total = base_iva + iva
    return {
        "subtotal_items": round(subtotal_items, 0),
        "intermediacion": round(intermediacion, 0),
        "pct_intermediacion": pct_intermediacion,
        "base_iva": round(base_iva, 0),
        "iva": round(iva, 0),
        "pct_iva": pct_iva,
        "total": round(total, 0),
    }

def formato_peso(valor: float) -> str:
    """Formatea un número como peso colombiano: $1.361.000.000"""
    return f"${valor:,.0f}".replace(",", ".")

def pct_del_presupuesto(total_evento: float, presupuesto_total: float) -> float:
    if presupuesto_total == 0:
        return 0
    return round((total_evento / presupuesto_total) * 100, 2)
```

---

## LAS 10 ETAPAS DEL FLUJO

Cada evento tiene exactamente estas 10 etapas, **creadas automáticamente** al crear el evento con `estado = 'pendiente'`:

| N° | Nombre | Documento PDF | Dato extra que pide |
|----|--------|--------------|---------------------|
| 1 | Solicitud de evento | ✅ Formato de Solicitud de Evento | — |
| 2 | Radicado interno | — | Número de radicado + fecha |
| 3 | Solicitud al operador | ✅ Acta de Solicitud al Operador | — |
| 4 | Recepción de cotizaciones | — | Confirmar 3 cotizaciones recibidas |
| 5 | Comparativo de cotizaciones | ✅ Cuadro Comparativo | Cotización recomendada |
| 6 | Aprobación / Orden de servicio | ✅ Orden de Servicio | — |
| 7 | Ejecución del evento | ✅ Acta de Ejecución | Asistentes reales, novedades |
| 8 | Carga de evidencias | — | Links/descripción de fotos y soportes |
| 9 | Acta de recibo y aprobación | ✅ Acta de Recibo | Cumplimiento por ítem |
| 10 | Registro de pago | — | Número de pago, fecha, valor, referencia |

**Reglas de flujo:**
- Una etapa solo puede completarse si la etapa anterior está `completado` (flujo secuencial estricto).
- Excepción: la etapa 8 (evidencias) puede completarse en paralelo con la 7.
- Al completar la etapa 10, el estado del evento pasa automáticamente a `pagado`.
- Las etapas con PDF muestran botón "Generar y descargar PDF" que genera el documento en tiempo real con los datos actuales del evento.
- Si se regenera el PDF de una etapa ya completada, reemplaza el anterior.

---

## LOS 6 DOCUMENTOS PDF — utils/pdf_arm.py

Usa **ReportLab**. Todos los documentos deben tener:
- **Header:** Logo placeholder (cuadro gris con texto "LOGO") + "AGENCIA REGIONAL DE MOVILIDAD" (negrita 14pt) + "Sistema de Gestión de Eventos" (10pt gris)
- **Subheader de trazabilidad:** Código del evento + Fecha de generación del documento, en recuadro con borde azul
- **Footer en cada página:** Línea horizontal + "Documento generado automáticamente por el Sistema de Gestión de Eventos ARM — " + fecha/hora + " | Página N de M"
- **Formato:** Letter (21.59 × 27.94 cm), márgenes 2 cm todos los lados
- **Fuente:** Helvetica (incluida en ReportLab, sin instalación extra)
- **Colores institucionales:** Azul ARM `#1a56db`, gris oscuro `#1f2937`

---

### Documento 1 — Formato de Solicitud de Evento (Etapa 1)

```
FORMATO DE SOLICITUD DE EVENTO
Código del evento: [ARM-OPE-2026-XXX]       Fecha de solicitud: [fecha generación]

INFORMACIÓN GENERAL
Dependencia solicitante: ___    Responsable ARM: ___    Cargo: ___
Correo: ___                     Teléfono: ___

INFORMACIÓN DEL EVENTO
Nombre del evento: ___
Objetivo: ___
Descripción: ___
Tipo de actividad:  [X] Mesa de trabajo  [ ] Comité  [ ] Capacitación  [ ] Taller
                   [ ] Rueda de prensa  [X] Evento institucional  [ ] Rendición de cuentas
                   [ ] Bienestar  [ ] Otro

Fecha del evento: ___     Hora inicio: ___     Hora fin: ___

LUGAR
Municipio: ___       Dirección: ___
Modalidad:  [X] Presencial  [ ] Virtual  [ ] Mixta

ASISTENTES
Cantidad estimada: ___    Perfil de asistentes: ___    Invitados especiales: ___

SERVICIOS REQUERIDOS (marcar los aplicables del evento)
[ ] Salón       [ ] Sonido       [ ] Pantalla      [ ] Video beam    [ ] Streaming
[ ] Fotografía  [ ] Video        [ ] Escarapelas   [ ] Material POP  [ ] Transporte
[ ] Hospedaje   [ ] Refrigerios  [ ] Almuerzo      [ ] Cena          [ ] Estación café
[ ] Convocatoria [ ] Certificados [ ] Memorias     [ ] Otro

OBSERVACIONES ESPECIALES / NOTAS DE FACTURACIÓN
_______________________________________________

                    _______________________
                    Firma Responsable ARM
                    Nombre: ___   Cargo: ___   Fecha: ___
```

---

### Documento 2 — Acta de Solicitud al Operador (Etapa 3)

```
ACTA DE SOLICITUD DE SERVICIO LOGÍSTICO
No. [código-etapa3]

Entre los suscritos, se deja constancia que la Agencia Regional de Movilidad solicitó
al Operador Logístico la estructuración y cotización del siguiente evento:

Nombre del evento:            ___
Código del evento:            ARM-OPE-2026-XXX
Fecha del evento:             ___
Lugar:                        ___, ___
Número estimado de asistentes: ___
Dependencia solicitante:      ___
Responsable ARM:              ___

SERVICIOS REQUERIDOS:
[tabla con todos los ítems del evento: categoría | ítem | cantidad | especificaciones]

Se solicita al Operador Logístico presentar la propuesta técnica y económica
correspondiente dentro de los plazos establecidos contractualmente.

Fecha de solicitud: ___

____________________________          ____________________________
Supervisor ARM                         Representante Operador
Nombre:                                Nombre:
Cargo:                                 Cargo:
Fecha:                                 Fecha:
```

---

### Documento 3 — Cuadro Comparativo de Cotizaciones (Etapa 5)

```
CUADRO COMPARATIVO DE COTIZACIONES
Evento: [nombre]    Código: [ARM-OPE-2026-XXX]    Fecha: ___

[TABLA COMPARATIVA]
Servicio | Especificación | Proveedor 1 (nombre) | Proveedor 2 (nombre) | Proveedor 3 (nombre) | Recomendado
---------|---------------|---------------------|---------------------|---------------------|------------
[ítem 1] | [espec]       | $xxx                | $xxx                | $xxx                | Proveedor 2
...

TOTALES:                $xxx total P1   $xxx total P2   $xxx total P3

JUSTIFICACIÓN:
"Se recomienda la oferta presentada por [proveedor] por cumplir las especificaciones
técnicas requeridas y representar la mejor relación costo-beneficio para la Agencia."
[campo editable]

____________________________
Supervisor ARM
Nombre:   Cargo:   Fecha:
```

---

### Documento 4 — Orden de Servicio (Etapa 6)

```
ORDEN DE SERVICIO APROBADA
Número de orden: [ARM-OPE-2026-XXX-OS]

Evento:    ___           Código: ARM-OPE-2026-XXX
Fecha:     ___           Lugar: ___

DESGLOSE FINANCIERO APROBADO:
  Subtotal ítems:              $xxx
  Intermediación operador (10%): $xxx
  Subtotal antes de IVA:        $xxx
  IVA (19%):                    $xxx
  ─────────────────────────────────
  TOTAL APROBADO:               $xxx

SERVICIOS AUTORIZADOS:
[tabla agrupada por categoría: categoría | ítem | cantidad | valor]

⚠ IMPORTANTE: El operador logístico NO debe iniciar actividades
sin este documento debidamente firmado por el Supervisor ARM.

____________________________
Supervisor ARM
Nombre:   Cargo:   Fecha:
```

---

### Documento 5 — Acta de Ejecución del Evento (Etapa 7)

```
ACTA DE EJECUCIÓN DEL EVENTO
Código: ARM-OPE-2026-XXX

Nombre del evento:    ___
Fecha de ejecución:   ___     Lugar: ___
Hora inicio real:     ___     Hora fin real: ___

ASISTENCIA:
  Estimada: ___ personas     Real: ___ personas

SERVICIOS PRESTADOS:
[tabla: ítem | ¿Se prestó? (Sí/No/Parcial) | Observaciones]

NOVEDADES / OBSERVACIONES:
_______________________________________________

Registro fotográfico adjunto:   [X] Sí    [ ] No
Número de registros fotográficos: ___

____________________________     ____________________________
Supervisor ARM                    Coordinador Operador
Nombre:                           Nombre:
Cargo:                            Cargo:
Fecha:                            Fecha:
```

---

### Documento 6 — Acta de Recibo y Aprobación (Etapa 9)

```
ACTA DE RECIBO Y APROBACIÓN
Código: ARM-OPE-2026-XXX

Evento ejecutado:   ___
Fecha de ejecución: ___

VALORES:
  Valor aprobado en orden de servicio: $xxx
  Valor ejecutado:                     $xxx
  Diferencia:                          $xxx

CUMPLIMIENTO POR SERVICIO:
[tabla: ítem | Aprobado | Ejecutado | Cumplimiento (Sí/No/Parcial) | Observaciones]

OBSERVACIONES GENERALES:
_______________________________________________

DECLARACIÓN DE CONFORMIDAD:
La Agencia Regional de Movilidad declara haber recibido a satisfacción los
servicios prestados por el Operador Logístico en el evento descrito.

⚠ NOTA: Este documento es requisito indispensable para el proceso de pago.

____________________________  ____________________________  ____________________________
Supervisor ARM                 Director/a ARM                 Coordinador Operador
Nombre:                        Nombre:                        Nombre:
Cargo:                         Cargo:                         Cargo:
Fecha:                         Fecha:                         Fecha:
```

---

## VISTAS PRINCIPALES

### app.py — Dashboard de presupuesto

**Sidebar (siempre visible):**
- Logo ARM placeholder
- Campo PIN para activar modo edición (si PIN correcto → `st.session_state['modo_edicion'] = True`)
- Si modo edición activo: parámetros editables → Presupuesto total, % Intermediación, % IVA
- Indicador visual: 🔒 Solo lectura / ✏️ Modo edición

**Cuerpo principal:**

```
KPIs principales (4 métricas en columnas):
│ Presupuesto total │ Comprometido │ Disponible │ Eventos activos │
│  $1.361.000.000   │    $xxx      │    $xxx    │      NN         │

Barra de progreso presupuesto total:
[██████████░░░░░░░░░░] 52% ocupado
(verde < 70% | ámbar 70-90% | rojo > 90%)

Tabla resumen por línea estratégica:
│ Línea │ Presupuesto asignado │ Comprometido │ Ejecutado │ Disponible │ Eventos │ % ocupado │
│ ████ Posicionamiento institucional │ $606M │ ... │

Gráfico de barras (Plotly): Presupuesto asignado vs. Comprometido por línea
```

---

### pages/1_Eventos.py — Lista de eventos

**Filtros en la parte superior:** Línea estratégica | Estado | Responsable ARM | Mes | Prioridad

**Tabla principal** con columnas:
`Código | Nombre | Línea | Fecha | Responsable | Estado | Costo total | % presupuesto | Etapa actual`

- Cada fila tiene badge de estado con color (borrador=gris, solicitado=azul, aprobado=verde, etc.)
- Botón "Nuevo evento" (solo en modo edición): abre formulario completo
- Botón "Ver detalle" en cada fila: navega a Detalle_Evento con `st.query_params`
- Alerta visual si un evento supera el presupuesto estimado de su línea

---

### pages/2_Detalle_Evento.py — Detalle completo de un evento

Recibe `evento_id` por `st.query_params`. Muestra header con código, nombre, línea (badge de color) y estado.

**5 tabs:**

**Tab 1: Información** — Formulario completo de edición (solo en modo edición). Todos los campos del evento.

**Tab 2: Ítems** — `st.data_editor` con columnas:
`Categoría | Ítem | Cantidad | Costo unitario | Subtotal | Especificaciones | Proveedor | Disponible | Observaciones`

Al pie del editor, recuadro de costeo automático:
```
  Subtotal ítems:              $xxx
  Intermediación (10%):         $xxx
  Base antes de IVA:            $xxx
  IVA (19%):                    $xxx
  ══════════════════════════════════
  TOTAL DEL EVENTO:             $xxx
  % del presupuesto total:     x.xx%
```
Botón "Generar Brief" → descarga un PDF con todos los ítems ordenados por categoría para entregar al operador.

**Tab 3: Flujo — 10 Etapas** — Stepper visual con:
- Barra horizontal de progreso (etapas completadas / 10)
- Para cada etapa: número, nombre, estado (badge), fecha de completado, responsable, observaciones
- Botón "Marcar como completada" (solo en modo edición, solo si etapa anterior está completa)
- Botón "Generar PDF" en etapas que tienen documento asociado
- Etapa 2: campo para ingresar número de radicado
- Etapa 4: checklist de 3 cotizaciones recibidas
- Etapa 7: campos para asistentes reales y novedades
- Etapa 8: campo para URLs/descripciones de evidencias
- Etapa 10: campos para número de pago, fecha y valor pagado

**Tab 4: Cotizaciones** — Formulario para 3 cotizaciones:
- Proveedor, NIT, contacto, fecha, vigencia, tabla de ítems con precios
- Selector de cotización recomendada
- Campo de justificación (con texto sugerido automático)

**Tab 5: Documentos** — Lista de los 6 documentos con estado (generado/pendiente) y botón de descarga.

---

### pages/3_Comparativo.py

- Selector de evento
- Tabla editable con las 3 cotizaciones cargadas en Tab 4 del detalle
- Resumen financiero comparativo
- Botón "Generar PDF Comparativo"

---

### pages/4_Documentos.py

- Filtro por evento, tipo de documento, estado
- Tabla: Código evento | Nombre evento | Tipo documento | Etapa | Estado | Fecha generación | Descargar
- Botón "Regenerar" en cada documento

---

### pages/5_Resumen.py

- **Conteo de eventos por línea y por estado** (métricas + gráfico dona)
- **Timeline del año 2026** — gráfico Gantt horizontal con todos los eventos por mes
- **Tabla de seguimiento** (replicando la hoja "Seguimiento" del Excel):
  `Evento | Presupuesto aprobado | Ejecutado | % ejecución | Fecha solicitud | Fecha entrega | Cumplimiento | Observaciones | Evidencias`
- Botón "Exportar a Excel" → descarga `.xlsx` con pandas

---

## SISTEMA DE ACCESO (sin costo, simple)

En `utils/db.py` implementar:

```python
def verificar_pin(pin_ingresado: str) -> bool:
    """
    Verifica el PIN de edición contra el guardado en la tabla parametros.
    El PIN por defecto es '2026'. Se puede cambiar desde la app.
    """
    params = obtener_parametros()
    return pin_ingresado == params.get("edit_pin", "2026")
```

En el **sidebar de todas las páginas**, mostrar:
- Si `st.session_state.get('modo_edicion')` es False/None: campo contraseña + botón "Activar edición"
- Si es True: mensaje verde "✏️ Modo edición activo" + botón "Cerrar sesión de edición"
- La sesión de edición no caduca (persiste mientras el navegador esté abierto)

Todos los botones de crear/editar/completar etapas verifican `st.session_state.get('modo_edicion')`. Si es False, muestran `st.warning("Activa el modo edición para modificar datos.")`.

---

## CONFIGURACIÓN DE CONEXIÓN

### .streamlit/secrets.toml.example
```toml
[supabase]
url = "https://TU_PROYECTO.supabase.co"
key = "TU_ANON_KEY_AQUI"
```

### utils/db.py — patrón de conexión
```python
import streamlit as st
from supabase import create_client, Client

@st.cache_resource
def get_supabase() -> Client:
    url = st.secrets["supabase"]["url"]
    key = st.secrets["supabase"]["key"]
    return create_client(url, key)
```

Todas las operaciones van en try/except. Si falla la conexión, mostrar:
```python
st.error("⏳ Base de datos iniciando (Supabase free tier)... Espera 30 segundos y recarga la página.")
```

---

## REQUIREMENTS.TXT

```
streamlit>=1.32.0
supabase>=2.3.0
pandas>=2.0.0
reportlab>=4.1.0
plotly>=5.18.0
openpyxl>=3.1.0
python-dotenv>=1.0.0
```

---

## .GITIGNORE

```
.streamlit/secrets.toml
*.db
*.env
__pycache__/
*.pyc
.DS_Store
venv/
```

---

## README.MD — instrucciones de instalación

Incluir secciones:
1. **Requisitos previos** (Python 3.11+, cuenta Supabase, cuenta GitHub)
2. **Paso 1 — Supabase:** crear proyecto → ir a SQL Editor → pegar y ejecutar el SQL de tablas → copiar URL y anon key del panel Settings > API
3. **Paso 2 — Configuración local:** clonar repo → crear `.streamlit/secrets.toml` con las credenciales → `pip install -r requirements.txt` → `streamlit run app.py`
4. **Paso 3 — Primer arranque:** la app detecta que las tablas están vacías y ofrece botón "Cargar datos iniciales" que ejecuta `seed.py`
5. **Deploy en Streamlit Cloud:** push a GitHub → ir a share.streamlit.io → conectar repo → en "Advanced settings > Secrets" pegar el contenido del secrets.toml
6. **PIN de edición por defecto:** `2026` (cambiar en la app: Parámetros > PIN)
7. **Nota Supabase free tier:** si la app no responde al primer intento, esperar 30 segundos y recargar (el proyecto se reactiva solo)

---

## CRITERIOS DE ACEPTACIÓN

La entrega está completa cuando todo esto funciona:

1. `streamlit run app.py` arranca sin errores y muestra el dashboard con las 7 líneas y sus presupuestos asignados.
2. Se puede crear un evento nuevo con todos sus campos y el código ARM-OPE-2026-XXX se asigna automáticamente.
3. Se pueden agregar ítems a un evento y el desglose **subtotal → intermediación (10%) → base IVA → IVA (19%) → total** calcula correctamente. Ejemplo de verificación: ítems = $6.810.000 → intermediación = $681.000 → base = $7.491.000 → IVA = $1.423.290 → total = $8.914.290.
4. Las 10 etapas se avanzan secuencialmente y no se puede saltar etapas.
5. Los 6 documentos PDF se generan, tienen el formato correcto con header/footer ARM, y se descargan sin errores.
6. El cuadro comparativo de 3 cotizaciones se puede completar y exportar a PDF.
7. El dashboard de presupuesto refleja en tiempo real comprometido vs. disponible por línea.
8. El PIN de edición bloquea correctamente todas las acciones de escritura.
9. Los 30+ eventos de la matriz están pre-cargados al inicializar.
10. El README tiene instrucciones claras para instalar en local y deployar en Streamlit Cloud + Supabase.

---

*Fin del prompt. Construye el sistema completo, archivo por archivo, sin omitir ninguno.*
*No uses datos de ejemplo ficticios — usa los eventos reales de la matriz incluidos en este prompt.*
*Si algo no está especificado, toma la decisión más simple y documéntala con un comentario.*
