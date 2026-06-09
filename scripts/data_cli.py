#!/usr/bin/env python3
"""Carga / guarda AppData JSON ↔ SQLite (eventos_arm.db). Uso: data_cli.py load|save"""
import json
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "eventos_arm.db"
sys.path.insert(0, str(ROOT))


def _conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _migrate(conn):
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS web_app_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            payload TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    """)
    extras = [
        "tipo_gasto TEXT", "tipo_conteo TEXT", "cantidad_planeada INTEGER",
        "cantidad_ejecutada INTEGER DEFAULT 0", "publico_objetivo TEXT",
        "alcance_esperado TEXT", "ventana_temporal TEXT", "evidencias_notas TEXT",
        "evidencias_urls TEXT", "asistentes_reales INTEGER", "novedades_ejecucion TEXT",
    ]
    cols = {r[1] for r in conn.execute("PRAGMA table_info(eventos)").fetchall()}
    for col_def in extras:
        name = col_def.split()[0]
        if name not in cols:
            conn.execute(f"ALTER TABLE eventos ADD COLUMN {col_def}")
    conn.commit()


def _ensure_seed():
    conn = _conn()
    n = conn.execute("SELECT COUNT(*) FROM eventos").fetchone()[0]
    conn.close()
    if n > 0:
        return
    from utils.seed import inicializar_datos  # noqa: E402
    from utils import db as udb  # noqa: E402
    udb._init_sqlite()
    inicializar_datos()


def _row_dict(row):
    return dict(row) if row else None


def _bool(v):
    return bool(v) if v is not None else False


def load_state():
    _ensure_seed()
    conn = _conn()
    _migrate(conn)
    row = conn.execute("SELECT payload FROM web_app_state WHERE id=1").fetchone()
    conn.close()
    if row and row["payload"]:
        return json.loads(row["payload"])
    return _build_from_db()


def _build_from_db():
    conn = _conn()
    _migrate(conn)
    params = _row_dict(conn.execute("SELECT * FROM parametros LIMIT 1").fetchone()) or {}
    lineas = [_row_dict(r) for r in conn.execute("SELECT * FROM lineas ORDER BY orden").fetchall()]
    eventos_raw = [_row_dict(r) for r in conn.execute("SELECT * FROM eventos ORDER BY id").fetchall()]
    items = []
    for r in conn.execute("SELECT * FROM items ORDER BY evento_id, orden, id").fetchall():
        it = _row_dict(r)
        it["disponible"] = _bool(it.pop("disponible", 1))
        items.append(it)
    etapas = [_row_dict(r) for r in conn.execute("SELECT * FROM etapas ORDER BY evento_id, numero").fetchall()]
    cots = []
    for r in conn.execute("SELECT * FROM cotizaciones ORDER BY evento_id, numero").fetchall():
        c = _row_dict(r)
        raw = c.pop("items_json", "[]") or "[]"
        try:
            c["items"] = json.loads(raw) if isinstance(raw, str) else raw
        except json.JSONDecodeError:
            c["items"] = []
        c["recibida"] = _bool(c.get("recibida", 0))
        c["recomendado"] = _bool(c.get("recomendado", 0))
        cots.append(c)
    audit = []
    for r in conn.execute("SELECT * FROM auditoria ORDER BY id DESC LIMIT 500").fetchall():
        a = _row_dict(r)
        audit.append({
            "id": a["id"],
            "evento_id": a.get("evento_id"),
            "accion": a.get("accion", ""),
            "detalle": a.get("detalle", ""),
            "ts": a.get("created_at", datetime.now().isoformat()),
        })
    conn.close()

    eventos = []
    for ev in eventos_raw:
        sr = ev.get("servicios_requeridos") or "[]"
        try:
            servicios = json.loads(sr) if isinstance(sr, str) else sr
        except json.JSONDecodeError:
            servicios = []
        eu = ev.get("evidencias_urls") or "[]"
        try:
            urls = json.loads(eu) if isinstance(eu, str) else (eu or [])
        except json.JSONDecodeError:
            urls = []
        eventos.append({
            "id": ev["id"],
            "codigo": ev.get("codigo", ""),
            "nombre": ev.get("nombre", ""),
            "linea_id": ev.get("linea_id"),
            "area": ev.get("area"),
            "dependencia_solicitante": ev.get("dependencia_solicitante"),
            "responsable_arm": ev.get("responsable_arm"),
            "fecha_evento": ev.get("fecha_evento"),
            "municipio": ev.get("municipio"),
            "descripcion": ev.get("descripcion"),
            "objetivo": ev.get("objetivo"),
            "presupuesto_estimado": ev.get("presupuesto_estimado") or 0,
            "estado": ev.get("estado", "borrador"),
            "prioridad": ev.get("prioridad", "media"),
            "aforo_estimado": ev.get("aforo_estimado"),
            "tipo_actividad": ev.get("tipo_actividad"),
            "tipo_gasto": ev.get("tipo_gasto"),
            "tipo_conteo": ev.get("tipo_conteo"),
            "cantidad_planeada": ev.get("cantidad_planeada"),
            "cantidad_ejecutada": ev.get("cantidad_ejecutada") or 0,
            "publico_objetivo": ev.get("publico_objetivo"),
            "alcance_esperado": ev.get("alcance_esperado"),
            "ventana_temporal": ev.get("ventana_temporal"),
            "servicios_requeridos": servicios,
            "numero_radicado": ev.get("numero_radicado"),
            "fecha_radicado": ev.get("fecha_radicado"),
            "asistentes_reales": ev.get("asistentes_reales"),
            "novedades_ejecucion": ev.get("novedades_ejecucion"),
            "evidencias_notas": ev.get("evidencias_notas"),
            "evidencias_urls": urls,
            "valor_pagado": ev.get("valor_pagado"),
            "fecha_pago": ev.get("fecha_pago"),
            "referencia_pago": ev.get("referencia_pago"),
        })

    max_ev = max((e["id"] for e in eventos), default=0)
    max_it = max((i["id"] for i in items), default=0)
    max_et = max((e["id"] for e in etapas), default=0)
    max_co = max((c["id"] for c in cots), default=0)
    max_au = max((a["id"] for a in audit), default=0)

    return {
        "parametros": {
            "presupuesto_total": params.get("presupuesto_total", 1361000000),
            "pct_intermediacion": params.get("pct_intermediacion", 10),
            "pct_iva": params.get("pct_iva", 19),
            "edit_pin": str(params.get("edit_pin", "2026")),
        },
        "lineas": [
            {
                "id": l["id"],
                "nombre": l["nombre"],
                "presupuesto_asignado": l.get("presupuesto_asignado", 0),
                "color_hex": l.get("color_hex", "#374151"),
                "icono": l.get("icono", "📋"),
                "orden": l.get("orden", 0),
            }
            for l in lineas
        ],
        "eventos": eventos,
        "items": items,
        "cotizaciones": cots,
        "etapas": etapas,
        "auditoria": audit,
        "nextEventoId": max_ev + 1,
        "nextItemId": max_it + 1,
        "nextEtapaId": max_et + 1,
        "nextCotizacionId": max_co + 1,
        "nextAuditoriaId": max_au + 1,
    }


def save_state(data: dict):
    conn = _conn()
    _migrate(conn)
    payload = json.dumps(data, ensure_ascii=False)
    conn.execute(
        "INSERT INTO web_app_state (id, payload, updated_at) VALUES (1, ?, ?) "
        "ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at",
        (payload, datetime.now().isoformat()),
    )

    p = data.get("parametros", {})
    conn.execute(
        "UPDATE parametros SET presupuesto_total=?, pct_intermediacion=?, pct_iva=?, edit_pin=?, updated_at=? WHERE id=1",
        (p.get("presupuesto_total"), p.get("pct_intermediacion"), p.get("pct_iva"), p.get("edit_pin"), datetime.now().isoformat()),
    )

    for ev in data.get("eventos", []):
        servicios = json.dumps(ev.get("servicios_requeridos") or [], ensure_ascii=False)
        urls = json.dumps(ev.get("evidencias_urls") or [], ensure_ascii=False)
        conn.execute(
            """UPDATE eventos SET
                codigo=?, nombre=?, linea_id=?, area=?, dependencia_solicitante=?,
                responsable_arm=?, fecha_evento=?, municipio=?, descripcion=?, objetivo=?,
                presupuesto_estimado=?, estado=?, prioridad=?, aforo_estimado=?, tipo_actividad=?,
                tipo_gasto=?, tipo_conteo=?, cantidad_planeada=?, cantidad_ejecutada=?,
                publico_objetivo=?, alcance_esperado=?, ventana_temporal=?, servicios_requeridos=?,
                numero_radicado=?, fecha_radicado=?, asistentes_reales=?, novedades_ejecucion=?,
                evidencias_notas=?, evidencias_urls=?, valor_pagado=?, fecha_pago=?, referencia_pago=?,
                fecha_actualizacion=?
            WHERE id=?""",
            (
                ev.get("codigo"), ev.get("nombre"), ev.get("linea_id"), ev.get("area"),
                ev.get("dependencia_solicitante"), ev.get("responsable_arm"), ev.get("fecha_evento"),
                ev.get("municipio"), ev.get("descripcion"), ev.get("objetivo"),
                ev.get("presupuesto_estimado", 0), ev.get("estado"), ev.get("prioridad"),
                ev.get("aforo_estimado"), ev.get("tipo_actividad"), ev.get("tipo_gasto"),
                ev.get("tipo_conteo"), ev.get("cantidad_planeada"), ev.get("cantidad_ejecutada", 0),
                ev.get("publico_objetivo"), ev.get("alcance_esperado"), ev.get("ventana_temporal"),
                servicios, ev.get("numero_radicado"), ev.get("fecha_radicado"),
                ev.get("asistentes_reales"), ev.get("novedades_ejecucion"),
                ev.get("evidencias_notas"), urls, ev.get("valor_pagado"),
                ev.get("fecha_pago"), ev.get("referencia_pago"), datetime.now().isoformat(),
                ev["id"],
            ),
        )

    for ev in data.get("eventos", []):
        eid = ev["id"]
        conn.execute("DELETE FROM items WHERE evento_id=?", (eid,))
        for it in [i for i in data.get("items", []) if i.get("evento_id") == eid]:
            conn.execute(
                """INSERT INTO items (id, evento_id, categoria, nombre, cantidad, costo_unitario,
                   especificaciones, proveedor, disponible, orden)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    it["id"], eid, it.get("categoria", "logistica"), it.get("nombre", ""),
                    it.get("cantidad", 1), it.get("costo_unitario", 0),
                    it.get("especificaciones"), it.get("proveedor", "Operador"),
                    1 if it.get("disponible") else 0, it.get("orden", 0),
                ),
            )
        conn.execute("DELETE FROM cotizaciones WHERE evento_id=?", (eid,))
        for c in [x for x in data.get("cotizaciones", []) if x.get("evento_id") == eid]:
            conn.execute(
                """INSERT INTO cotizaciones (id, evento_id, numero, proveedor_nombre, nit, total,
                   items_json, recomendado, justificacion)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    c["id"], eid, c.get("numero", 1), c.get("proveedor_nombre", ""),
                    c.get("nit"), c.get("total", 0),
                    json.dumps(c.get("items") or [], ensure_ascii=False),
                    1 if c.get("recomendado") else 0, c.get("justificacion"),
                ),
            )
        for et in [e for e in data.get("etapas", []) if e.get("evento_id") == eid]:
            conn.execute(
                """UPDATE etapas SET estado=?, fecha_completado=?, dato_extra=?
                   WHERE id=?""",
                (et.get("estado"), et.get("fecha_completado"), et.get("dato_extra"), et["id"]),
            )

    conn.commit()
    conn.close()
    return {"ok": True}


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "load"
    if cmd == "load":
        json.dump(load_state(), sys.stdout, ensure_ascii=False)
    elif cmd == "save":
        payload = json.load(sys.stdin)
        json.dump(save_state(payload), sys.stdout)
    else:
        print(json.dumps({"error": f"comando desconocido: {cmd}"}), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
