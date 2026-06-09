# -*- coding: utf-8 -*-
"""Cuadro comparativo de cotizaciones."""

import json

import pandas as pd
import streamlit as st

from utils import db
from utils.calculos import formato_peso
from utils.pdf_arm import pdf_comparativo

st.set_page_config(page_title="Comparativo", page_icon="⚖️", layout="wide")

with st.spinner("Conectando..."):
    if not db.conectar():
        st.stop()

db.render_sidebar()
st.title("Cuadro comparativo de cotizaciones")

eventos = db.listar_eventos()
if not eventos:
    st.info("No hay eventos.")
    st.stop()

opciones = {f"{e.get('codigo', '')} — {e['nombre']}": e["id"] for e in eventos}
sel = st.selectbox("Seleccionar evento", list(opciones.keys()))
evento_id = opciones[sel]
evento = db.obtener_evento(evento_id)
items = db.listar_items(evento_id)
cots = db.listar_cotizaciones(evento_id)

if len(cots) < 3:
    st.warning("Completa las 3 cotizaciones en el detalle del evento (tab Cotizaciones).")
    if st.button("Ir al detalle"):
        st.query_params["evento_id"] = str(evento_id)
        st.switch_page("pages/2_Detalle_Evento.py")
    st.stop()

provs = [c.get("proveedor_nombre") or f"Proveedor {i+1}" for i, c in enumerate(cots[:3])]
rec = next((c for c in cots if c.get("recomendado")), cots[0])

rows = []
for it in items:
    precios = []
    for c in cots[:3]:
        ij = c.get("items_json") or []
        if isinstance(ij, str):
            ij = json.loads(ij) if ij else []
        match = next((x for x in ij if x.get("nombre") == it.get("nombre")), {})
        precios.append(float(match.get("precio") or 0))
    rows.append({
        "Servicio": it.get("nombre"),
        "Especificación": it.get("especificaciones") or "",
        provs[0]: precios[0], provs[1]: precios[1], provs[2]: precios[2],
        "Recomendado": rec.get("proveedor_nombre") if rec and rec.get("recomendado") else "—",
    })

df = pd.DataFrame(rows)
st.dataframe(df, use_container_width=True)

totales = {provs[i]: df[provs[i]].sum() for i in range(3)}
c1, c2, c3 = st.columns(3)
c1.metric(provs[0], formato_peso(totales[provs[0]]))
c2.metric(provs[1], formato_peso(totales[provs[1]]))
c3.metric(provs[2], formato_peso(totales[provs[2]]))

if rec:
    st.info(f"Recomendado: **{rec.get('proveedor_nombre')}** — {rec.get('justificacion') or ''}")

pdf = pdf_comparativo(evento, cots, items)
st.download_button(
    "Generar PDF Comparativo", pdf,
    file_name=f"{evento.get('codigo')}_comparativo.pdf", mime="application/pdf",
)
