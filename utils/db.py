# -*- coding: utf-8 -*-
"""
Capa de datos: Supabase (producción) con fallback SQLite local si no hay secrets.
Decisión de diseño: SQLite permite desarrollo sin cuenta Supabase; en producción usar secrets.toml.
"""

import json
import sqlite3
from datetime import datetime, date
from pathlib import Path

import streamlit as st

from utils.calculos import ETAPAS_DEF

DB_PATH = Path(__file__).resolve().parent.parent / "eventos_arm.db"
_usando_supabase = None


def _tiene_supabase() -> bool:
    global _usando_supabase
    if _usando_supabase is not None:
        return _usando_supabase
    try:
        _usando_supabase = bool(st.secrets.get("supabase", {}).get("url"))
    except Exception:
        _usando_supabase = False
    return _usando_supabase


@st.cache_resource
def get_supabase():
    from supabase import create_client
    url = st.secrets["supabase"]["url"]
    key = st.secrets["supabase"]["key"]
    return create_client(url, key)


def backend_label() -> str:
    return "Supabase" if _tiene_supabase() else "SQLite (local)"


# ── SQLite helpers ──────────────────────────────────────────────────────────

def _sqlite_conn():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def _init_sqlite():
    conn = _sqlite_conn()
    c = conn.cursor()
    c.executescript("""
        CREATE TABLE IF NOT EXISTS parametros (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            presupuesto_total REAL DEFAULT 1361000000,
            pct_intermediacion REAL DEFAULT 10.0,
            pct_iva REAL DEFAULT 19.0,
            nombre_entidad TEXT DEFAULT 'Agencia Regional de Movilidad',
            sigla_entidad TEXT DEFAULT 'ARM',
            codigo_contrato TEXT DEFAULT 'ARM-OPE-2026',
            nombre_operador TEXT DEFAULT 'Operador Logístico',
            edit_pin TEXT DEFAULT '2026',
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS lineas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            presupuesto_asignado REAL DEFAULT 0,
            color_hex TEXT DEFAULT '#374151',
            icono TEXT DEFAULT '📋',
            orden INTEGER DEFAULT 0,
            activa INTEGER DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS evento_seq (val INTEGER DEFAULT 0);
        INSERT OR IGNORE INTO evento_seq (rowid, val) VALUES (1, 0);
        CREATE TABLE IF NOT EXISTS eventos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            codigo TEXT UNIQUE,
            nombre TEXT NOT NULL,
            linea_id INTEGER,
            area TEXT, dependencia_solicitante TEXT,
            responsable_arm TEXT, cargo_responsable TEXT,
            correo_responsable TEXT, telefono_responsable TEXT,
            tipo_actividad TEXT DEFAULT 'evento_institucional',
            descripcion TEXT, objetivo TEXT,
            fecha_evento TEXT, hora_inicio TEXT DEFAULT '08:00', hora_fin TEXT DEFAULT '17:00',
            municipio TEXT DEFAULT 'Por definir', direccion TEXT,
            modalidad TEXT DEFAULT 'presencial', aforo_estimado INTEGER DEFAULT 0,
            perfil_asistentes TEXT, invitados_especiales TEXT,
            servicios_requeridos TEXT DEFAULT '[]', notas_facturacion TEXT,
            presupuesto_estimado REAL DEFAULT 0, estado TEXT DEFAULT 'borrador',
            prioridad TEXT DEFAULT 'media', disponible INTEGER DEFAULT 1,
            numero_radicado TEXT, fecha_radicado TEXT,
            valor_pagado REAL DEFAULT 0, fecha_pago TEXT, referencia_pago TEXT,
            fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
            fecha_actualizacion TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            evento_id INTEGER, categoria TEXT DEFAULT 'logistica',
            nombre TEXT NOT NULL, cantidad INTEGER DEFAULT 1,
            costo_unitario REAL DEFAULT 0, especificaciones TEXT,
            proveedor TEXT DEFAULT 'Operador', observaciones TEXT,
            disponible INTEGER DEFAULT 1, orden INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS cotizaciones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            evento_id INTEGER, numero INTEGER DEFAULT 1,
            proveedor_nombre TEXT, nit TEXT, contacto TEXT,
            telefono_contacto TEXT, fecha_cotizacion TEXT,
            vigencia_dias INTEGER DEFAULT 30, items_json TEXT DEFAULT '[]',
            total REAL DEFAULT 0, recomendado INTEGER DEFAULT 0,
            justificacion TEXT, observaciones TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS etapas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            evento_id INTEGER, numero INTEGER NOT NULL,
            nombre TEXT NOT NULL, descripcion TEXT,
            estado TEXT DEFAULT 'pendiente',
            fecha_inicio TEXT, fecha_completado TEXT,
            responsable TEXT, observaciones TEXT, dato_extra TEXT,
            documento_generado INTEGER DEFAULT 0,
            UNIQUE(evento_id, numero)
        );
        CREATE TABLE IF NOT EXISTS evidencias (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            evento_id INTEGER, tipo TEXT DEFAULT 'foto',
            descripcion TEXT, url TEXT, nombre_archivo TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS auditoria (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            evento_id INTEGER, codigo_evento TEXT,
            accion TEXT, detalle TEXT, usuario TEXT DEFAULT 'ARM',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    """)
    n = c.execute("SELECT COUNT(*) FROM parametros").fetchone()[0]
    if n == 0:
        c.execute("INSERT INTO parametros DEFAULT VALUES")
    conn.commit()
    conn.close()


def _row_dict(row):
    if row is None:
        return None
    if isinstance(row, dict):
        return row
    return dict(row)


def _rows(rows):
    return [_row_dict(r) for r in rows]


def _next_codigo_sqlite():
    conn = _sqlite_conn()
    c = conn.cursor()
    c.execute("UPDATE evento_seq SET val = val + 1 WHERE rowid = 1")
    seq = c.execute("SELECT val FROM evento_seq WHERE rowid = 1").fetchone()[0]
    conn.commit()
    conn.close()
    return f"ARM-OPE-2026-{seq:03d}"


def _serialize(data: dict) -> dict:
    out = {}
    for k, v in data.items():
        if isinstance(v, (date, datetime)):
            out[k] = v.isoformat()
        elif isinstance(v, bool):
            out[k] = int(v) if not _tiene_supabase() else v
        else:
            out[k] = v
    return out


# ── Conexión inicial ────────────────────────────────────────────────────────

def conectar():
    """Inicializa backend; muestra spinner si Supabase tarda."""
    if not _tiene_supabase():
        _init_sqlite()
        return True
    try:
        get_supabase().table("parametros").select("id").limit(1).execute()
        return True
    except Exception as e:
        st.error("⏳ Base de datos iniciando (Supabase free tier)... Espera 30 segundos y recarga la página.")
        st.caption(str(e))
        return False


# ── Parámetros ──────────────────────────────────────────────────────────────

def obtener_parametros() -> dict:
    if _tiene_supabase():
        r = get_supabase().table("parametros").select("*").limit(1).execute()
        return r.data[0] if r.data else {}
    conn = _sqlite_conn()
    row = conn.execute("SELECT * FROM parametros LIMIT 1").fetchone()
    conn.close()
    return _row_dict(row) or {}


def actualizar_parametros(data: dict):
    data = _serialize({**data, "updated_at": datetime.now().isoformat()})
    if _tiene_supabase():
        pid = obtener_parametros().get("id", 1)
        get_supabase().table("parametros").update(data).eq("id", pid).execute()
    else:
        conn = _sqlite_conn()
        cols = ", ".join(f"{k}=?" for k in data)
        conn.execute(f"UPDATE parametros SET {cols} WHERE id=1", list(data.values()))
        conn.commit()
        conn.close()


def verificar_pin(pin_ingresado: str) -> bool:
    params = obtener_parametros()
    return pin_ingresado == str(params.get("edit_pin", "2026"))


# ── Líneas ──────────────────────────────────────────────────────────────────

def contar_lineas() -> int:
    if _tiene_supabase():
        r = get_supabase().table("lineas").select("id", count="exact").execute()
        return r.count or 0
    conn = _sqlite_conn()
    n = conn.execute("SELECT COUNT(*) FROM lineas").fetchone()[0]
    conn.close()
    return n


def listar_lineas() -> list:
    if _tiene_supabase():
        r = get_supabase().table("lineas").select("*").order("orden").execute()
        return r.data or []
    conn = _sqlite_conn()
    rows = conn.execute("SELECT * FROM lineas ORDER BY orden").fetchall()
    conn.close()
    return _rows(rows)


def insert_linea(data: dict) -> dict:
    data = _serialize(data)
    if _tiene_supabase():
        r = get_supabase().table("lineas").insert(data).execute()
        return r.data[0]
    conn = _sqlite_conn()
    cols = ", ".join(data.keys())
    ph = ", ".join("?" * len(data))
    cur = conn.execute(f"INSERT INTO lineas ({cols}) VALUES ({ph})", list(data.values()))
    conn.commit()
    row = conn.execute("SELECT * FROM lineas WHERE id=?", (cur.lastrowid,)).fetchone()
    conn.close()
    return _row_dict(row)


# ── Eventos ─────────────────────────────────────────────────────────────────

def listar_eventos(filtros: dict = None) -> list:
    if _tiene_supabase():
        q = get_supabase().table("eventos").select("*, lineas(nombre, color_hex, icono, presupuesto_asignado)")
        if filtros:
            for k, v in filtros.items():
                if v and v != "Todos":
                    q = q.eq(k, v)
        r = q.order("fecha_evento").execute()
        return r.data or []
    conn = _sqlite_conn()
    sql = "SELECT e.*, l.nombre as linea_nombre, l.color_hex, l.icono, l.presupuesto_asignado as linea_presupuesto FROM eventos e LEFT JOIN lineas l ON e.linea_id=l.id WHERE 1=1"
    params = []
    if filtros:
        if filtros.get("linea_id"):
            sql += " AND e.linea_id=?"; params.append(filtros["linea_id"])
        if filtros.get("estado") and filtros["estado"] != "Todos":
            sql += " AND e.estado=?"; params.append(filtros["estado"])
        if filtros.get("responsable_arm") and filtros["responsable_arm"] != "Todos":
            sql += " AND e.responsable_arm=?"; params.append(filtros["responsable_arm"])
        if filtros.get("prioridad") and filtros["prioridad"] != "Todos":
            sql += " AND e.prioridad=?"; params.append(filtros["prioridad"])
    sql += " ORDER BY e.fecha_evento IS NULL, e.fecha_evento"
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    return _rows(rows)


def obtener_evento(evento_id: int) -> dict:
    if _tiene_supabase():
        r = get_supabase().table("eventos").select("*, lineas(nombre, color_hex, icono, presupuesto_asignado)").eq("id", evento_id).single().execute()
        return r.data
    conn = _sqlite_conn()
    row = conn.execute(
        "SELECT e.*, l.nombre as linea_nombre, l.color_hex, l.icono, l.presupuesto_asignado as linea_presupuesto "
        "FROM eventos e LEFT JOIN lineas l ON e.linea_id=l.id WHERE e.id=?", (evento_id,)
    ).fetchone()
    conn.close()
    return _row_dict(row)


def insert_evento(data: dict) -> dict:
    data = dict(data)
    if not data.get("codigo"):
        data["codigo"] = _next_codigo_sqlite() if not _tiene_supabase() else None
    data = _serialize(data)
    if _tiene_supabase():
        r = get_supabase().table("eventos").insert(data).execute()
        ev = r.data[0]
    else:
        conn = _sqlite_conn()
        cols = ", ".join(data.keys())
        ph = ", ".join("?" * len(data))
        cur = conn.execute(f"INSERT INTO eventos ({cols}) VALUES ({ph})", list(data.values()))
        conn.commit()
        ev = _row_dict(conn.execute("SELECT * FROM eventos WHERE id=?", (cur.lastrowid,)).fetchone())
        conn.close()
    for num, nombre, desc, _ in ETAPAS_DEF:
        insert_etapa({"evento_id": ev["id"], "numero": num, "nombre": nombre, "descripcion": desc or "", "estado": "pendiente"})
    return ev


def actualizar_evento(evento_id: int, data: dict):
    data = _serialize({**data, "fecha_actualizacion": datetime.now().isoformat()})
    if _tiene_supabase():
        get_supabase().table("eventos").update(data).eq("id", evento_id).execute()
    else:
        conn = _sqlite_conn()
        cols = ", ".join(f"{k}=?" for k in data)
        conn.execute(f"UPDATE eventos SET {cols} WHERE id=?", list(data.values()) + [evento_id])
        conn.commit()
        conn.close()


def eliminar_evento(evento_id: int):
    if _tiene_supabase():
        get_supabase().table("eventos").delete().eq("id", evento_id).execute()
    else:
        conn = _sqlite_conn()
        conn.execute("DELETE FROM items WHERE evento_id=?", (evento_id,))
        conn.execute("DELETE FROM cotizaciones WHERE evento_id=?", (evento_id,))
        conn.execute("DELETE FROM etapas WHERE evento_id=?", (evento_id,))
        conn.execute("DELETE FROM evidencias WHERE evento_id=?", (evento_id,))
        conn.execute("DELETE FROM eventos WHERE id=?", (evento_id,))
        conn.commit()
        conn.close()


# ── Ítems ───────────────────────────────────────────────────────────────────

def listar_items(evento_id: int) -> list:
    if _tiene_supabase():
        r = get_supabase().table("items").select("*").eq("evento_id", evento_id).order("orden").execute()
        return r.data or []
    conn = _sqlite_conn()
    rows = conn.execute("SELECT * FROM items WHERE evento_id=? ORDER BY orden", (evento_id,)).fetchall()
    conn.close()
    return _rows(rows)


def insert_item(data: dict) -> dict:
    data = _serialize(data)
    if _tiene_supabase():
        r = get_supabase().table("items").insert(data).execute()
        return r.data[0]
    conn = _sqlite_conn()
    cols = ", ".join(data.keys())
    ph = ", ".join("?" * len(data))
    cur = conn.execute(f"INSERT INTO items ({cols}) VALUES ({ph})", list(data.values()))
    conn.commit()
    row = conn.execute("SELECT * FROM items WHERE id=?", (cur.lastrowid,)).fetchone()
    conn.close()
    return _row_dict(row)


def guardar_items(evento_id: int, items: list):
    if _tiene_supabase():
        get_supabase().table("items").delete().eq("evento_id", evento_id).execute()
        if items:
            get_supabase().table("items").insert(items).execute()
    else:
        conn = _sqlite_conn()
        conn.execute("DELETE FROM items WHERE evento_id=?", (evento_id,))
        for i, it in enumerate(items):
            it = _serialize({**it, "evento_id": evento_id, "orden": i})
            cols = ", ".join(it.keys())
            ph = ", ".join("?" * len(it))
            conn.execute(f"INSERT INTO items ({cols}) VALUES ({ph})", list(it.values()))
        conn.commit()
        conn.close()


# ── Cotizaciones ────────────────────────────────────────────────────────────

def listar_cotizaciones(evento_id: int) -> list:
    if _tiene_supabase():
        r = get_supabase().table("cotizaciones").select("*").eq("evento_id", evento_id).order("numero").execute()
        return r.data or []
    conn = _sqlite_conn()
    rows = conn.execute("SELECT * FROM cotizaciones WHERE evento_id=? ORDER BY numero", (evento_id,)).fetchall()
    conn.close()
    return _rows(rows)


def guardar_cotizaciones(evento_id: int, cotizaciones: list):
    if _tiene_supabase():
        get_supabase().table("cotizaciones").delete().eq("evento_id", evento_id).execute()
        if cotizaciones:
            get_supabase().table("cotizaciones").insert(cotizaciones).execute()
    else:
        conn = _sqlite_conn()
        conn.execute("DELETE FROM cotizaciones WHERE evento_id=?", (evento_id,))
        for c in cotizaciones:
            c = _serialize({**c, "evento_id": evento_id})
            if isinstance(c.get("items_json"), (list, dict)):
                c["items_json"] = json.dumps(c["items_json"])
            cols = ", ".join(c.keys())
            ph = ", ".join("?" * len(c))
            conn.execute(f"INSERT INTO cotizaciones ({cols}) VALUES ({ph})", list(c.values()))
        conn.commit()
        conn.close()


# ── Etapas ──────────────────────────────────────────────────────────────────

def listar_etapas(evento_id: int) -> list:
    if _tiene_supabase():
        r = get_supabase().table("etapas").select("*").eq("evento_id", evento_id).order("numero").execute()
        return r.data or []
    conn = _sqlite_conn()
    rows = conn.execute("SELECT * FROM etapas WHERE evento_id=? ORDER BY numero", (evento_id,)).fetchall()
    conn.close()
    return _rows(rows)


def insert_etapa(data: dict) -> dict:
    data = _serialize(data)
    if _tiene_supabase():
        r = get_supabase().table("etapas").insert(data).execute()
        return r.data[0]
    conn = _sqlite_conn()
    cols = ", ".join(data.keys())
    ph = ", ".join("?" * len(data))
    cur = conn.execute(f"INSERT INTO etapas ({cols}) VALUES ({ph})", list(data.values()))
    conn.commit()
    row = conn.execute("SELECT * FROM etapas WHERE id=?", (cur.lastrowid,)).fetchone()
    conn.close()
    return _row_dict(row)


def actualizar_etapa(etapa_id: int, data: dict):
    data = _serialize(data)
    if _tiene_supabase():
        get_supabase().table("etapas").update(data).eq("id", etapa_id).execute()
    else:
        conn = _sqlite_conn()
        cols = ", ".join(f"{k}=?" for k in data)
        conn.execute(f"UPDATE etapas SET {cols} WHERE id=?", list(data.values()) + [etapa_id])
        conn.commit()
        conn.close()


def etapa_anterior_completa(evento_id: int, numero: int) -> bool:
    if numero <= 1:
        return True
    etapas = listar_etapas(evento_id)
    # Etapa 8 puede completarse en paralelo con 7
    if numero == 8:
        e7 = next((e for e in etapas if e["numero"] == 7), None)
        return e7 and e7.get("estado") == "completado"
    prev = next((e for e in etapas if e["numero"] == numero - 1), None)
    return prev and prev.get("estado") == "completado"


def completar_etapa(etapa_id: int, evento_id: int, numero: int, extra: dict = None):
    if not etapa_anterior_completa(evento_id, numero):
        raise ValueError("La etapa anterior debe estar completada.")
    data = {
        "estado": "completado",
        "fecha_completado": datetime.now().isoformat(),
    }
    if extra:
        data.update(extra)
    actualizar_etapa(etapa_id, data)
    if numero == 10:
        actualizar_evento(evento_id, {"estado": "pagado"})


def etapa_actual(evento_id: int) -> dict:
    etapas = listar_etapas(evento_id)
    for e in etapas:
        if e.get("estado") != "completado":
            return e
    return etapas[-1] if etapas else {}


# ── Evidencias ──────────────────────────────────────────────────────────────

def listar_evidencias(evento_id: int) -> list:
    if _tiene_supabase():
        r = get_supabase().table("evidencias").select("*").eq("evento_id", evento_id).execute()
        return r.data or []
    conn = _sqlite_conn()
    rows = conn.execute("SELECT * FROM evidencias WHERE evento_id=?", (evento_id,)).fetchall()
    conn.close()
    return _rows(rows)


def insert_evidencia(data: dict):
    data = _serialize(data)
    if _tiene_supabase():
        get_supabase().table("evidencias").insert(data).execute()
    else:
        conn = _sqlite_conn()
        cols = ", ".join(data.keys())
        ph = ", ".join("?" * len(data))
        conn.execute(f"INSERT INTO evidencias ({cols}) VALUES ({ph})", list(data.values()))
        conn.commit()
        conn.close()


# ── Auditoría ───────────────────────────────────────────────────────────────

def registrar_auditoria(evento_id, codigo_evento, accion, detalle, usuario="ARM"):
    data = _serialize({
        "evento_id": evento_id, "codigo_evento": codigo_evento,
        "accion": accion, "detalle": detalle, "usuario": usuario,
    })
    if _tiene_supabase():
        get_supabase().table("auditoria").insert(data).execute()
    else:
        conn = _sqlite_conn()
        cols = ", ".join(data.keys())
        ph = ", ".join("?" * len(data))
        conn.execute(f"INSERT INTO auditoria ({cols}) VALUES ({ph})", list(data.values()))
        conn.commit()
        conn.close()


# ── Sidebar compartido ──────────────────────────────────────────────────────

def render_sidebar():
    params = obtener_parametros()
    with st.sidebar:
        st.markdown(
            "<div style='background:#e5e7eb;height:60px;display:flex;align-items:center;"
            "justify-content:center;border-radius:8px;margin-bottom:8px;font-weight:bold;color:#6b7280'>LOGO ARM</div>",
            unsafe_allow_html=True,
        )
        st.caption(f"Backend: {backend_label()}")
        st.divider()

        if st.session_state.get("modo_edicion"):
            st.success("✏️ Modo edición activo")
            if st.button("Cerrar sesión de edición", use_container_width=True):
                st.session_state["modo_edicion"] = False
                st.rerun()
            st.divider()
            with st.expander("Parámetros del contrato"):
                p_total = st.number_input("Presupuesto total", value=int(params.get("presupuesto_total", 1361000000)), step=1_000_000)
                p_inter = st.number_input("% Intermediación", value=float(params.get("pct_intermediacion", 10)), step=0.5)
                p_iva = st.number_input("% IVA", value=float(params.get("pct_iva", 19)), step=0.5)
                p_pin = st.text_input("PIN de edición", value=str(params.get("edit_pin", "2026")))
                if st.button("Guardar parámetros", type="primary"):
                    actualizar_parametros({
                        "presupuesto_total": p_total, "pct_intermediacion": p_inter,
                        "pct_iva": p_iva, "edit_pin": p_pin,
                    })
                    st.rerun()
        else:
            st.info("🔒 Solo lectura")
            pin = st.text_input("PIN de edición", type="password")
            if st.button("Activar edición", use_container_width=True):
                if verificar_pin(pin):
                    st.session_state["modo_edicion"] = True
                    st.rerun()
                else:
                    st.error("PIN incorrecto.")


def modo_edicion_activo() -> bool:
    return bool(st.session_state.get("modo_edicion"))


def requiere_edicion():
    if not modo_edicion_activo():
        st.warning("Activa el modo edición para modificar datos.")
        return False
    return True
