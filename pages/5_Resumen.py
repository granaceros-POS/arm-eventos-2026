# -*- coding: utf-8 -*-
"""Reportes, gráficos y exportación Excel."""

import datetime as dt
import io

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from utils import db
from utils.calculos import calcular_costo_evento, formato_peso, subtotal_items, ESTADO_COLORES

st.set_page_config(page_title="Resumen", page_icon="📊", layout="wide")

with st.spinner("Conectando..."):
    if not db.conectar():
        st.stop()

db.render_sidebar()
st.title("Resumen y reportes 2026")

params = db.obtener_parametros()
pct_inter = float(params.get("pct_intermediacion", 10))
pct_iva = float(params.get("pct_iva", 19))
eventos = db.listar_eventos()
lineas = db.listar_lineas()

# Métricas por línea y estado
st.markdown("### Eventos por línea estratégica")
conteo_linea = {}
for ln in lineas:
    conteo_linea[ln["nombre"]] = sum(1 for e in eventos if e.get("linea_id") == ln["id"])
cols = st.columns(min(len(conteo_linea), 4) or 1)
for i, (nom, cnt) in enumerate(conteo_linea.items()):
    cols[i % len(cols)].metric(nom[:25], cnt)

st.markdown("### Eventos por estado")
conteo_estado = {}
for e in eventos:
    conteo_estado[e.get("estado", "borrador")] = conteo_estado.get(e.get("estado", "borrador"), 0) + 1
if conteo_estado:
    fig_dona = px.pie(names=list(conteo_estado.keys()), values=list(conteo_estado.values()), hole=0.4)
    fig_dona.update_layout(height=350, margin=dict(t=20))
    st.plotly_chart(fig_dona, use_container_width=True)

# Timeline Gantt 2026
st.markdown("### Timeline 2026")
gantt_rows = []
for e in eventos:
    if not e.get("fecha_evento"):
        continue
    try:
        fd = dt.date.fromisoformat(str(e["fecha_evento"]))
    except ValueError:
        continue
    linea = next((l["nombre"] for l in lineas if l["id"] == e.get("linea_id")), "")
    gantt_rows.append({
        "Evento": e.get("codigo", e["nombre"][:30]),
        "Inicio": fd.isoformat(),
        "Fin": (fd + dt.timedelta(days=1)).isoformat(),
        "Línea": linea,
    })

if gantt_rows:
    df_g = pd.DataFrame(gantt_rows)
    fig_g = px.timeline(df_g, x_start="Inicio", x_end="Fin", y="Evento", color="Línea")
    fig_g.update_yaxes(autorange="reversed")
    fig_g.update_layout(height=max(400, len(gantt_rows) * 25), xaxis_title="2026")
    st.plotly_chart(fig_g, use_container_width=True)
else:
    st.info("Sin fechas definidas para timeline.")

# Tabla seguimiento
st.markdown("### Tabla de seguimiento")
seg_rows = []
for e in eventos:
    items = db.listar_items(e["id"])
    total = calcular_costo_evento(subtotal_items(items), pct_inter, pct_iva)["total"]
    ejecutado = float(e.get("valor_pagado") or 0) if e.get("estado") == "pagado" else 0
    pct_ej = (ejecutado / total * 100) if total and ejecutado else 0
    etapas = db.listar_etapas(e["id"])
    e1 = next((x for x in etapas if x["numero"] == 1), {})
    e9 = next((x for x in etapas if x["numero"] == 9), {})
    evids = db.listar_evidencias(e["id"])
    seg_rows.append({
        "Evento": e.get("nombre"),
        "Código": e.get("codigo"),
        "Presupuesto aprobado": total,
        "Ejecutado": ejecutado or (total if e.get("estado") == "pagado" else 0),
        "% ejecución": round(pct_ej, 1),
        "Fecha solicitud": (e1.get("fecha_completado") or "")[:10],
        "Fecha entrega": (e9.get("fecha_completado") or "")[:10],
        "Cumplimiento": e.get("estado", ""),
        "Observaciones": e.get("notas_facturacion") or "",
        "Evidencias": len(evids),
    })

df_seg = pd.DataFrame(seg_rows)
st.dataframe(
    df_seg.assign(
        **{"Presupuesto aprobado": df_seg["Presupuesto aprobado"].apply(formato_peso),
           "Ejecutado": df_seg["Ejecutado"].apply(formato_peso),
           "% ejecución": df_seg["% ejecución"].apply(lambda x: f"{x}%")}
    ),
    use_container_width=True, hide_index=True,
)

# Exportar Excel
if st.button("Exportar a Excel"):
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df_seg.to_excel(writer, sheet_name="Seguimiento", index=False)
        pd.DataFrame(conteo_linea.items(), columns=["Línea", "Eventos"]).to_excel(writer, sheet_name="Por linea", index=False)
        pd.DataFrame(conteo_estado.items(), columns=["Estado", "Cantidad"]).to_excel(writer, sheet_name="Por estado", index=False)
    st.download_button(
        "Descargar .xlsx", buf.getvalue(),
        file_name="reporte_eventos_arm_2026.xlsx",
        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
