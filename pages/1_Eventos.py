# -*- coding: utf-8 -*-
"""Lista, filtros y CRUD de eventos."""

import datetime as dt

import pandas as pd
import streamlit as st

from utils import db
from utils.calculos import (
    calcular_costo_evento, formato_peso, subtotal_items, pct_del_presupuesto,
    ESTADO_COLORES, TIPOS_ACTIVIDAD,
)
from utils.seed import inicializar_datos

st.set_page_config(page_title="Eventos", page_icon="📅", layout="wide")

with st.spinner("Conectando..."):
    if not db.conectar():
        st.stop()

db.render_sidebar()

st.title("Eventos")
st.caption("Matriz anual de eventos ARM 2026")

if db.contar_lineas() == 0:
    st.warning("Sin datos. Ve al dashboard y carga los datos iniciales.")
    st.stop()

lineas = db.listar_lineas()
params = db.obtener_parametros()
pct_inter = float(params.get("pct_intermediacion", 10))
pct_iva = float(params.get("pct_iva", 19))
presu_total = float(params.get("presupuesto_total", 1361000000))

eventos_all = db.listar_eventos()
responsables = sorted({e.get("responsable_arm") for e in eventos_all if e.get("responsable_arm")})

c1, c2, c3, c4, c5 = st.columns(5)
f_linea = c1.selectbox("Línea", ["Todos"] + [l["nombre"] for l in lineas])
f_estado = c2.selectbox("Estado", ["Todos", "borrador", "solicitado", "en_cotizacion", "aprobado", "en_ejecucion", "ejecutado", "pagado", "cancelado"])
f_resp = c3.selectbox("Responsable", ["Todos"] + responsables)
f_mes = c4.selectbox("Mes", ["Todos"] + list(range(1, 13)))
f_prio = c5.selectbox("Prioridad", ["Todos", "alta", "media", "baja"])

filtros = {}
if f_linea != "Todos":
    filtros["linea_id"] = next(l["id"] for l in lineas if l["nombre"] == f_linea)
if f_estado != "Todos":
    filtros["estado"] = f_estado
if f_resp != "Todos":
    filtros["responsable_arm"] = f_resp
if f_prio != "Todos":
    filtros["prioridad"] = f_prio

eventos = db.listar_eventos(filtros)
if f_mes != "Todos":
    eventos = [e for e in eventos if e.get("fecha_evento") and dt.date.fromisoformat(str(e["fecha_evento"])).month == f_mes]

if db.modo_edicion_activo() and st.button("➕ Nuevo evento", type="primary"):
    st.session_state["mostrar_form_nuevo"] = True

if st.session_state.get("mostrar_form_nuevo") and db.modo_edicion_activo():
    with st.form("nuevo_evento"):
        st.subheader("Nuevo evento")
        nombre = st.text_input("Nombre *")
        linea_id = st.selectbox("Línea", lineas, format_func=lambda x: x["nombre"])
        area = st.text_input("Área / dependencia")
        responsable = st.text_input("Responsable ARM")
        fecha = st.date_input("Fecha del evento", value=None)
        presu_est = st.number_input("Presupuesto estimado", min_value=0, step=100000)
        prioridad = st.selectbox("Prioridad", ["alta", "media", "baja"])
        tipo = st.selectbox("Tipo actividad", TIPOS_ACTIVIDAD)
        descripcion = st.text_area("Descripción")
        if st.form_submit_button("Crear evento"):
            if not nombre.strip():
                st.error("Nombre obligatorio.")
            else:
                ev = db.insert_evento({
                    "nombre": nombre.strip(), "linea_id": linea_id["id"],
                    "area": area, "responsable_arm": responsable,
                    "fecha_evento": fecha.isoformat() if fecha else None,
                    "presupuesto_estimado": presu_est, "prioridad": prioridad,
                    "tipo_actividad": tipo, "descripcion": descripcion,
                })
                st.session_state.pop("mostrar_form_nuevo", None)
                st.success(f"Evento creado: {ev.get('codigo')}")
                st.rerun()

rows = []
for ev in eventos:
    items = db.listar_items(ev["id"])
    total = calcular_costo_evento(subtotal_items(items), pct_inter, pct_iva)["total"]
    pct = pct_del_presupuesto(total, presu_total)
    et = db.etapa_actual(ev["id"])
    linea_nom = ev.get("linea_nombre") or (ev.get("lineas") or {}).get("nombre", "")
    presu_linea = float(ev.get("linea_presupuesto") or (ev.get("lineas") or {}).get("presupuesto_asignado") or 0)
    alerta = total > float(ev.get("presupuesto_estimado") or 0) and ev.get("presupuesto_estimado")

    rows.append({
        "id": ev["id"],
        "Código": ev.get("codigo", ""),
        "Nombre": ev.get("nombre", ""),
        "Línea": linea_nom,
        "Fecha": ev.get("fecha_evento") or "—",
        "Responsable": ev.get("responsable_arm") or "—",
        "Estado": ev.get("estado", "borrador"),
        "Costo total": total,
        "% presupuesto": pct,
        "Etapa": f"{et.get('numero', '—')}. {et.get('nombre', '—')}",
        "_alerta": alerta,
    })

if not rows:
    st.info("No hay eventos con estos filtros.")
else:
    df = pd.DataFrame(rows)
    st.dataframe(
        df.drop(columns=["id", "_alerta", "Costo total"]).assign(
            **{"Costo total": df["Costo total"].apply(formato_peso),
               "% presupuesto": df["% presupuesto"].apply(lambda x: f"{x}%")}
        ),
        use_container_width=True, hide_index=True,
    )
    for r in rows:
        if r["_alerta"]:
            st.warning(f"⚠ {r['Código']} — {r['Nombre']}: costo supera presupuesto estimado.")

    st.markdown("### Acciones")
    for r in rows:
        col1, col2 = st.columns([4, 1])
        col1.write(f"**{r['Código']}** — {r['Nombre']}")
        if col2.button("Ver detalle", key=f"det_{r['id']}"):
            st.query_params["evento_id"] = str(r["id"])
            st.switch_page("pages/2_Detalle_Evento.py")
