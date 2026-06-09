# -*- coding: utf-8 -*-
"""Dashboard principal de presupuesto — Sistema de Gestión de Eventos ARM."""

import streamlit as st
import plotly.graph_objects as go
import pandas as pd

from utils import db
from utils.calculos import calcular_costo_evento, formato_peso, subtotal_items, pct_del_presupuesto
from utils.seed import inicializar_datos

st.set_page_config(page_title="Eventos ARM", page_icon="📋", layout="wide", initial_sidebar_state="expanded")


def color_barra(pct: float) -> str:
    if pct < 70:
        return "#057a55"
    if pct < 90:
        return "#d97706"
    return "#dc2626"


def calcular_metricas():
    params = db.obtener_parametros()
    lineas = db.listar_lineas()
    eventos = db.listar_eventos()
    pct_inter = float(params.get("pct_intermediacion", 10))
    pct_iva = float(params.get("pct_iva", 19))
    presu_total = float(params.get("presupuesto_total", 1361000000))

    comprometido = 0.0
    ejecutado = 0.0
    por_linea = []

    for ln in lineas:
        evs_linea = [e for e in eventos if e.get("linea_id") == ln["id"]]
        comp = 0.0
        ejec = 0.0
        for ev in evs_linea:
            items = db.listar_items(ev["id"])
            total = calcular_costo_evento(subtotal_items(items), pct_inter, pct_iva)["total"]
            comp += total
            if ev.get("estado") in ("ejecutado", "pagado"):
                ejec += float(ev.get("valor_pagado") or total)
        comprometido += comp
        ejecutado += ejec
        asignado = float(ln.get("presupuesto_asignado", 0))
        pct = (comp / asignado * 100) if asignado else 0
        por_linea.append({
            "Línea": f"{ln.get('icono', '')} {ln['nombre']}",
            "Presupuesto asignado": asignado,
            "Comprometido": comp,
            "Ejecutado": ejec,
            "Disponible": asignado - comp,
            "Eventos": len(evs_linea),
            "% ocupado": round(pct, 1),
            "color": ln.get("color_hex", "#374151"),
        })

    activos = sum(1 for e in eventos if e.get("estado") not in ("pagado", "cancelado"))
    return params, presu_total, comprometido, ejecutado, activos, por_linea, eventos


def main():
    with st.spinner("Conectando con la base de datos..."):
        if not db.conectar():
            return

    db.render_sidebar()

    if db.contar_lineas() == 0:
        st.title("Sistema de Gestión de Eventos ARM")
        st.info("No hay datos iniciales. Carga la matriz de eventos 2026 para comenzar.")
        if st.button("Cargar datos iniciales", type="primary"):
            inicializar_datos()
            st.success("34 eventos y 7 líneas estratégicas cargados.")
            st.rerun()
        return

    params, presu_total, comprometido, ejecutado, activos, por_linea, eventos = calcular_metricas()
    pct_ocupado = pct_del_presupuesto(comprometido, presu_total)

    st.title("Agencia Regional de Movilidad")
    st.subheader("Dashboard de presupuesto — Contrato operador logístico 2026")

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Presupuesto total", formato_peso(presu_total))
    c2.metric("Comprometido", formato_peso(comprometido))
    c3.metric("Disponible", formato_peso(presu_total - comprometido))
    c4.metric("Eventos activos", activos)

    color = color_barra(pct_ocupado)
    st.markdown(
        f"<div style='background:#f1f5f9;border-radius:9999px;height:22px;overflow:hidden;margin:8px 0'>"
        f"<div style='height:100%;width:{min(pct_ocupado, 100)}%;background:{color};border-radius:9999px'></div></div>"
        f"<p style='color:{color};font-weight:600;margin:0'>{pct_ocupado}% del presupuesto total comprometido</p>",
        unsafe_allow_html=True,
    )
    if pct_ocupado >= 90:
        st.warning("Presupuesto total cerca del límite.")

    st.markdown("### Resumen por línea estratégica")
    df = pd.DataFrame(por_linea)
    st.dataframe(
        df[["Línea", "Presupuesto asignado", "Comprometido", "Ejecutado", "Disponible", "Eventos", "% ocupado"]].map(
            lambda x: formato_peso(x) if isinstance(x, (int, float)) and abs(x) > 1000 else x
        ),
        use_container_width=True, hide_index=True,
    )

    st.markdown("### Presupuesto asignado vs. comprometido")
    fig = go.Figure()
    fig.add_trace(go.Bar(name="Asignado", x=df["Línea"], y=df["Presupuesto asignado"], marker_color="#93c5fd"))
    fig.add_trace(go.Bar(name="Comprometido", x=df["Línea"], y=df["Comprometido"], marker_color="#1a56db"))
    fig.update_layout(barmode="group", height=400, margin=dict(t=30), legend=dict(orientation="h"))
    st.plotly_chart(fig, use_container_width=True)

    st.caption(f"Contrato {params.get('codigo_contrato', 'ARM-OPE-2026')} — {params.get('nombre_operador', 'Operador Logístico')}")


if __name__ == "__main__":
    main()
