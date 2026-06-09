# -*- coding: utf-8 -*-
"""Detalle completo de un evento: info, ítems, flujo 10 etapas, cotizaciones, documentos."""

import json
import datetime as dt

import pandas as pd
import streamlit as st

from utils import db
from utils.calculos import (
    CATEGORIAS, CAT_NOMBRE, NOMBRE_CAT, ETAPAS_DEF,
    calcular_costo_evento, formato_peso, subtotal_items, pct_del_presupuesto, TIPOS_ACTIVIDAD,
)
from utils.pdf_arm import generar_documento, pdf_brief_items

st.set_page_config(page_title="Detalle Evento", page_icon="🔍", layout="wide")

with st.spinner("Conectando..."):
    if not db.conectar():
        st.stop()

db.render_sidebar()

evento_id = st.query_params.get("evento_id")
if not evento_id:
    st.warning("Selecciona un evento desde la lista de Eventos.")
    if st.button("Ir a Eventos"):
        st.switch_page("pages/1_Eventos.py")
    st.stop()

try:
    evento_id = int(evento_id)
except ValueError:
    st.error("ID de evento inválido.")
    st.stop()

evento = db.obtener_evento(evento_id)
if not evento:
    st.error("Evento no encontrado.")
    st.stop()

params = db.obtener_parametros()
pct_inter = float(params.get("pct_intermediacion", 10))
pct_iva = float(params.get("pct_iva", 19))
presu_total = float(params.get("presupuesto_total", 1361000000))
linea_nom = evento.get("linea_nombre") or (evento.get("lineas") or {}).get("nombre", "")
color = evento.get("color_hex") or (evento.get("lineas") or {}).get("color_hex", "#374151")

st.markdown(
    f"<span style='background:{color};color:white;padding:4px 10px;border-radius:4px;font-size:12px'>{linea_nom}</span> "
    f"**{evento.get('codigo', '')}** — {evento.get('nombre', '')} · Estado: `{evento.get('estado', 'borrador')}`",
    unsafe_allow_html=True,
)

tab_info, tab_items, tab_flujo, tab_cot, tab_docs = st.tabs(
    ["Información", "Ítems", "Flujo — 10 Etapas", "Cotizaciones", "Documentos"]
)

# ── Tab Información ─────────────────────────────────────────────────────────
with tab_info:
    if db.modo_edicion_activo():
        with st.form("edit_evento"):
            nombre = st.text_input("Nombre *", value=evento.get("nombre", ""))
            c1, c2 = st.columns(2)
            area = c1.text_input("Área", value=evento.get("area") or "")
            dep = c2.text_input("Dependencia solicitante", value=evento.get("dependencia_solicitante") or "")
            c3, c4 = st.columns(2)
            resp = c3.text_input("Responsable ARM", value=evento.get("responsable_arm") or "")
            cargo = c4.text_input("Cargo", value=evento.get("cargo_responsable") or "")
            c5, c6 = st.columns(2)
            correo = c5.text_input("Correo", value=evento.get("correo_responsable") or "")
            tel = c6.text_input("Teléfono", value=evento.get("telefono_responsable") or "")
            desc = st.text_area("Descripción", value=evento.get("descripcion") or "")
            obj = st.text_area("Objetivo", value=evento.get("objetivo") or "")
            c7, c8, c9 = st.columns(3)
            fv = None
            if evento.get("fecha_evento"):
                try:
                    fv = dt.date.fromisoformat(str(evento["fecha_evento"]))
                except ValueError:
                    pass
            fecha = c7.date_input("Fecha evento", value=fv)
            hi = c8.text_input("Hora inicio", value=evento.get("hora_inicio", "08:00"))
            hf = c9.text_input("Hora fin", value=evento.get("hora_fin", "17:00"))
            c10, c11, c12 = st.columns(3)
            mun = c10.text_input("Municipio", value=evento.get("municipio") or "")
            dir_ = c11.text_input("Dirección", value=evento.get("direccion") or "")
            mod = c12.selectbox("Modalidad", ["presencial", "virtual", "mixta"],
                                index=["presencial", "virtual", "mixta"].index(evento.get("modalidad", "presencial")))
            c13, c14 = st.columns(2)
            aforo = c13.number_input("Aforo estimado", value=int(evento.get("aforo_estimado") or 0))
            prio = c14.selectbox("Prioridad", ["alta", "media", "baja"],
                                 index=["alta", "media", "baja"].index(evento.get("prioridad", "media")))
            tipo = st.selectbox("Tipo actividad", TIPOS_ACTIVIDAD,
                                index=TIPOS_ACTIVIDAD.index(evento.get("tipo_actividad", "evento_institucional")))
            notas = st.text_area("Notas facturación", value=evento.get("notas_facturacion") or "")
            presu_est = st.number_input("Presupuesto estimado", value=int(float(evento.get("presupuesto_estimado") or 0)))
            if st.form_submit_button("Guardar", type="primary"):
                db.actualizar_evento(evento_id, {
                    "nombre": nombre, "area": area, "dependencia_solicitante": dep,
                    "responsable_arm": resp, "cargo_responsable": cargo,
                    "correo_responsable": correo, "telefono_responsable": tel,
                    "descripcion": desc, "objetivo": obj,
                    "fecha_evento": fecha.isoformat() if fecha else None,
                    "hora_inicio": hi, "hora_fin": hf, "municipio": mun, "direccion": dir_,
                    "modalidad": mod, "aforo_estimado": aforo, "prioridad": prio,
                    "tipo_actividad": tipo, "notas_facturacion": notas, "presupuesto_estimado": presu_est,
                })
                st.success("Guardado.")
                st.rerun()
        if st.button("Eliminar evento", type="secondary"):
            if db.requiere_edicion():
                db.eliminar_evento(evento_id)
                st.switch_page("pages/1_Eventos.py")
    else:
        st.json({k: evento.get(k) for k in [
            "codigo", "nombre", "area", "responsable_arm", "fecha_evento",
            "municipio", "descripcion", "objetivo", "presupuesto_estimado", "estado",
        ]})

# ── Tab Ítems ───────────────────────────────────────────────────────────────
with tab_items:
    items = db.listar_items(evento_id)
    cat_opts = [n for _, n in CATEGORIAS]

    if items:
        df = pd.DataFrame([{
            "Categoría": CAT_NOMBRE.get(it.get("categoria"), "Otros"),
            "Ítem": it.get("nombre", ""),
            "Cantidad": int(it.get("cantidad") or 1),
            "Costo unitario": float(it.get("costo_unitario") or 0),
            "Especificaciones": it.get("especificaciones") or "",
            "Proveedor": it.get("proveedor") or "Operador",
            "Disponible": bool(it.get("disponible")),
            "Observaciones": it.get("observaciones") or "",
        } for it in items])
    else:
        df = pd.DataFrame(columns=["Categoría", "Ítem", "Cantidad", "Costo unitario",
                                   "Especificaciones", "Proveedor", "Disponible", "Observaciones"])

    edited = st.data_editor(
        df, num_rows="dynamic", use_container_width=True, disabled=not db.modo_edicion_activo(),
        column_config={
            "Categoría": st.column_config.SelectboxColumn(options=cat_opts),
            "Cantidad": st.column_config.NumberColumn(min_value=0),
            "Costo unitario": st.column_config.NumberColumn(min_value=0, format="%d"),
            "Disponible": st.column_config.CheckboxColumn(),
        },
    )

    if db.modo_edicion_activo() and st.button("Guardar ítems", key="save_items"):
        nuevos = []
        for _, row in edited.iterrows():
            if not str(row.get("Ítem", "")).strip():
                continue
            cat = NOMBRE_CAT.get(row.get("Categoría"), "otros")
            nuevos.append({
                "categoria": cat, "nombre": str(row["Ítem"]).strip(),
                "cantidad": int(row.get("Cantidad") or 1),
                "costo_unitario": float(row.get("Costo unitario") or 0),
                "especificaciones": str(row.get("Especificaciones") or ""),
                "proveedor": str(row.get("Proveedor") or "Operador"),
                "disponible": bool(row.get("Disponible")),
                "observaciones": str(row.get("Observaciones") or ""),
            })
        db.guardar_items(evento_id, nuevos)
        st.rerun()

    sub = sum(float(r.get("Cantidad") or 0) * float(r.get("Costo unitario") or 0) for _, r in edited.iterrows() if r.get("Ítem"))
    costo = calcular_costo_evento(sub, pct_inter, pct_iva)
    st.markdown(f"""
    **Costeo automático**
    - Subtotal ítems: {formato_peso(costo['subtotal_items'])}
    - Intermediación ({pct_inter}%): {formato_peso(costo['intermediacion'])}
    - Base antes de IVA: {formato_peso(costo['base_iva'])}
    - IVA ({pct_iva}%): {formato_peso(costo['iva'])}
    - **TOTAL:** {formato_peso(costo['total'])} ({pct_del_presupuesto(costo['total'], presu_total)}% del presupuesto total)
    """)
    items_act = db.listar_items(evento_id)
    pdf = pdf_brief_items(evento, items_act)
    st.download_button("Generar Brief (PDF)", pdf, file_name=f"brief_{evento.get('codigo')}.pdf", mime="application/pdf")

# ── Tab Flujo ───────────────────────────────────────────────────────────────
with tab_flujo:
    etapas = db.listar_etapas(evento_id)
    completadas = sum(1 for e in etapas if e.get("estado") == "completado")
    st.progress(completadas / 10, text=f"{completadas}/10 etapas completadas")

    for et in etapas:
        num = et["numero"]
        _, _, _, tiene_pdf = ETAPAS_DEF[num - 1]
        estado = et.get("estado", "pendiente")
        icon = "✅" if estado == "completado" else "⏳"
        with st.expander(f"{icon} Etapa {num}: {et['nombre']} — {estado}", expanded=(estado == "pendiente")):
            st.write(et.get("descripcion") or "")
            if et.get("fecha_completado"):
                st.caption(f"Completada: {et['fecha_completado']}")
            if et.get("dato_extra"):
                st.info(et["dato_extra"])

            # Campos especiales por etapa
            extra_data = {}
            if num == 2 and db.modo_edicion_activo():
                rad = st.text_input("Número radicado", value=evento.get("numero_radicado") or "", key=f"rad_{num}")
                frad = st.date_input("Fecha radicado", key=f"frad_{num}")
                extra_data["dato_extra"] = f"Radicado: {rad} — {frad}"
                if st.button("Guardar radicado", key=f"save_rad_{num}"):
                    db.actualizar_evento(evento_id, {"numero_radicado": rad, "fecha_radicado": frad.isoformat()})
                    st.rerun()
            elif num == 4 and db.modo_edicion_activo():
                cots = db.listar_cotizaciones(evento_id)
                checks = st.checkbox("3 cotizaciones recibidas", value=len(cots) >= 3, key=f"c4_{num}")
                extra_data["dato_extra"] = "3 cotizaciones confirmadas" if checks else "Pendiente cotizaciones"
            elif num == 7 and db.modo_edicion_activo():
                asist = st.number_input("Asistentes reales", key=f"a7_{num}")
                noved = st.text_area("Novedades", key=f"n7_{num}")
                extra_data["dato_extra"] = f"Asistentes: {asist}. Novedades: {noved}"
            elif num == 8 and db.modo_edicion_activo():
                ev_url = st.text_area("URLs / descripción evidencias", key=f"e8_{num}")
                extra_data["dato_extra"] = ev_url
            elif num == 10 and db.modo_edicion_activo():
                ref = st.text_input("Referencia pago", value=evento.get("referencia_pago") or "", key=f"ref10")
                vp = st.number_input("Valor pagado", value=int(float(evento.get("valor_pagado") or 0)), key=f"vp10")
                fp = st.date_input("Fecha pago", key=f"fp10")
                if st.button("Registrar pago", key=f"pay10"):
                    db.actualizar_evento(evento_id, {"referencia_pago": ref, "valor_pagado": vp, "fecha_pago": fp.isoformat()})
                    st.rerun()

            col_a, col_b = st.columns(2)
            if tiene_pdf:
                items_p = db.listar_items(evento_id)
                cots_p = db.listar_cotizaciones(evento_id)
                fname, pdf_bytes = generar_documento(num, evento, items_p, cots_p, params, et.get("dato_extra") or "")
                col_a.download_button("Generar PDF", pdf_bytes, file_name=fname, mime="application/pdf", key=f"pdf_{num}")

            if db.modo_edicion_activo() and estado != "completado":
                if col_b.button("Marcar completada", key=f"done_{num}"):
                    try:
                        upd = {"observaciones": et.get("observaciones") or ""}
                        if extra_data.get("dato_extra"):
                            upd["dato_extra"] = extra_data["dato_extra"]
                        if tiene_pdf:
                            upd["documento_generado"] = True
                        db.completar_etapa(et["id"], evento_id, num, upd)
                        if num == 2 and evento.get("numero_radicado"):
                            db.actualizar_evento(evento_id, {"estado": "solicitado"})
                        elif num == 6:
                            db.actualizar_evento(evento_id, {"estado": "aprobado"})
                        elif num == 7:
                            db.actualizar_evento(evento_id, {"estado": "en_ejecucion"})
                        elif num == 9:
                            db.actualizar_evento(evento_id, {"estado": "ejecutado"})
                        st.rerun()
                    except ValueError as ex:
                        st.error(str(ex))
            elif not db.modo_edicion_activo() and estado != "completado":
                st.caption("Activa modo edición para avanzar etapas.")

# ── Tab Cotizaciones ────────────────────────────────────────────────────────
with tab_cot:
    items = db.listar_items(evento_id)
    cots = db.listar_cotizaciones(evento_id)
    while len(cots) < 3:
        cots.append({"numero": len(cots) + 1, "proveedor_nombre": "", "items_json": [], "total": 0})

    recomendado_idx = next((i for i, c in enumerate(cots) if c.get("recomendado")), 0)
    just_def = next((c.get("justificacion") for c in cots if c.get("justificacion")), "")

    for i in range(3):
        st.markdown(f"#### Cotización {i + 1}")
        c = cots[i]
        c1, c2, c3 = st.columns(3)
        prov = c1.text_input("Proveedor", value=c.get("proveedor_nombre") or "", key=f"p{i}", disabled=not db.modo_edicion_activo())
        nit = c2.text_input("NIT", value=c.get("nit") or "", key=f"n{i}", disabled=not db.modo_edicion_activo())
        contacto = c3.text_input("Contacto", value=c.get("contacto") or "", key=f"ct{i}", disabled=not db.modo_edicion_activo())

        ij = c.get("items_json") or []
        if isinstance(ij, str):
            ij = json.loads(ij) if ij else []
        if not ij and items:
            ij = [{"nombre": it["nombre"], "precio": 0} for it in items]

        df_c = pd.DataFrame(ij if ij else [{"nombre": "", "precio": 0}])
        if "precio" not in df_c.columns:
            df_c["precio"] = 0
        ed = st.data_editor(df_c, key=f"cot_ed_{i}", disabled=not db.modo_edicion_activo())
        cots[i] = {
            **c, "numero": i + 1, "proveedor_nombre": prov, "nit": nit, "contacto": contacto,
            "items_json": ed.to_dict("records"), "total": float(ed["precio"].sum()) if "precio" in ed else 0,
            "recomendado": False,
        }

    rec = st.selectbox("Cotización recomendada", [1, 2, 3], index=recomendado_idx, format_func=lambda x: f"Proveedor {x}")
    prov_rec = cots[rec - 1].get("proveedor_nombre") or f"Proveedor {rec}"
    just_sug = f"Se recomienda la oferta presentada por {prov_rec} por cumplir las especificaciones técnicas requeridas y representar la mejor relación costo-beneficio para la Agencia."
    just = st.text_area("Justificación", value=just_def or just_sug, disabled=not db.modo_edicion_activo())

    if db.modo_edicion_activo() and st.button("Guardar cotizaciones", type="primary"):
        for j, c in enumerate(cots):
            c["recomendado"] = (j == rec - 1)
            c["justificacion"] = just if j == rec - 1 else c.get("justificacion", "")
        db.guardar_cotizaciones(evento_id, cots)
        st.success("Cotizaciones guardadas.")
        st.rerun()

# ── Tab Documentos ──────────────────────────────────────────────────────────
with tab_docs:
    st.markdown("Documentos formales requeridos por Control Interno y Contraloría:")
    docs = [(n, d, pdf) for n, d, pdf in [
        (1, "Formato de Solicitud de Evento", True),
        (3, "Acta de Solicitud al Operador", True),
        (5, "Cuadro Comparativo", True),
        (6, "Orden de Servicio", True),
        (7, "Acta de Ejecución", True),
        (9, "Acta de Recibo y Aprobación", True),
    ]]
    etapas = {e["numero"]: e for e in db.listar_etapas(evento_id)}
    items_d = db.listar_items(evento_id)
    cots_d = db.listar_cotizaciones(evento_id)

    for num, nombre, _ in docs:
        et = etapas.get(num, {})
        gen = "✅ Generado" if et.get("documento_generado") or et.get("estado") == "completado" else "⏳ Pendiente"
        c1, c2 = st.columns([3, 1])
        c1.write(f"**{nombre}** (Etapa {num}) — {gen}")
        fname, pdf_b = generar_documento(num, evento, items_d, cots_d, params, et.get("dato_extra") or "")
        c2.download_button("Descargar", pdf_b, file_name=fname, mime="application/pdf", key=f"dl_doc_{num}")
