# -*- coding: utf-8 -*-
"""Centro de descarga de PDFs."""

import streamlit as st

from utils import db
from utils.calculos import ETAPAS_DEF
from utils.pdf_arm import generar_documento

st.set_page_config(page_title="Documentos", page_icon="📄", layout="wide")

with st.spinner("Conectando..."):
    if not db.conectar():
        st.stop()

db.render_sidebar()
st.title("Centro de documentos")

DOCS = {n: d for n, d, p in [(e[0], e[2], e[3]) for e in ETAPAS_DEF if e[3]]}

eventos = db.listar_eventos()
params = db.obtener_parametros()

f_evento = st.selectbox("Filtrar por evento", ["Todos"] + [f"{e.get('codigo')} — {e['nombre']}" for e in eventos])
f_tipo = st.selectbox("Tipo documento", ["Todos"] + list(DOCS.values()))
f_estado = st.selectbox("Estado", ["Todos", "Generado", "Pendiente"])

rows = []
for ev in eventos:
    ev_label = f"{ev.get('codigo')} — {ev['nombre']}"
    if f_evento != "Todos" and ev_label != f_evento:
        continue
    etapas = {e["numero"]: e for e in db.listar_etapas(ev["id"])}
    items = db.listar_items(ev["id"])
    cots = db.listar_cotizaciones(ev["id"])
    for num, nombre in DOCS.items():
        if f_tipo != "Todos" and f_tipo != nombre:
            continue
        et = etapas.get(num, {})
        gen = et.get("documento_generado") or et.get("estado") == "completado"
        estado = "Generado" if gen else "Pendiente"
        if f_estado != "Todos" and f_estado != estado:
            continue
        rows.append({
            "evento_id": ev["id"], "num": num,
            "Código": ev.get("codigo"), "Evento": ev.get("nombre"),
            "Documento": nombre, "Etapa": num, "Estado": estado,
            "Fecha": et.get("fecha_completado") or "—",
        })

if not rows:
    st.info("Sin documentos con estos filtros.")
else:
    for r in rows:
        c1, c2, c3 = st.columns([3, 1, 1])
        c1.write(f"**{r['Código']}** — {r['Documento']} ({r['Estado']})")
        ev = db.obtener_evento(r["evento_id"])
        items = db.listar_items(r["evento_id"])
        cots = db.listar_cotizaciones(r["evento_id"])
        et = db.listar_etapas(r["evento_id"])
        et_extra = next((e.get("dato_extra") for e in et if e["numero"] == r["num"]), "")
        fname, pdf = generar_documento(r["num"], ev, items, cots, params, et_extra or "")
        c2.download_button("Descargar", pdf, file_name=fname, mime="application/pdf", key=f"dl_{r['evento_id']}_{r['num']}")
        if c3.button("Regenerar", key=f"reg_{r['evento_id']}_{r['num']}"):
            st.caption("PDF regenerado con datos actuales (descarga arriba).")
