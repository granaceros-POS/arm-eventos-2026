-- SISTEMA DE GESTIÓN DE EVENTOS ARM — Ejecutar en Supabase SQL Editor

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

CREATE TABLE lineas (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    presupuesto_asignado NUMERIC DEFAULT 0,
    color_hex TEXT DEFAULT '#374151',
    icono TEXT DEFAULT '📋',
    orden INT DEFAULT 0,
    activa BOOLEAN DEFAULT TRUE
);

CREATE SEQUENCE IF NOT EXISTS evento_seq START 1;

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

CREATE TABLE evidencias (
    id SERIAL PRIMARY KEY,
    evento_id INT REFERENCES eventos(id) ON DELETE CASCADE,
    tipo TEXT DEFAULT 'foto',
    descripcion TEXT,
    url TEXT,
    nombre_archivo TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE auditoria (
    id SERIAL PRIMARY KEY,
    evento_id INT,
    codigo_evento TEXT,
    accion TEXT,
    detalle TEXT,
    usuario TEXT DEFAULT 'ARM',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
