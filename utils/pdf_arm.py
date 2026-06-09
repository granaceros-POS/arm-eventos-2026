# -*- coding: utf-8 -*-
"""Generación de los 6 documentos PDF formales ARM con ReportLab."""

import io
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, PageBreak,
)

from utils.calculos import CAT_NOMBRE, formato_peso, calcular_costo_evento

AZUL = colors.HexColor("#1a56db")
GRIS = colors.HexColor("#1f2937")
MARGEN = 2 * cm


def _estilos():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="TituloARM", fontName="Helvetica-Bold", fontSize=14, textColor=GRIS))
    styles.add(ParagraphStyle(name="Subtitulo", fontName="Helvetica", fontSize=10, textColor=colors.grey))
    styles.add(ParagraphStyle(name="DocTitulo", fontName="Helvetica-Bold", fontSize=12, textColor=AZUL, spaceAfter=12))
    styles.add(ParagraphStyle(name="NormalARM", fontName="Helvetica", fontSize=9, textColor=GRIS, leading=14))
    styles.add(ParagraphStyle(name="Firma", fontName="Helvetica", fontSize=9, textColor=GRIS, alignment=TA_CENTER))
    return styles


class _FooterCanvas:
    def __init__(self, fecha_gen):
        self.fecha_gen = fecha_gen

    def on_page(self, canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(AZUL)
        canvas.line(MARGEN, 1.5 * cm, letter[0] - MARGEN, 1.5 * cm)
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(colors.grey)
        txt = (
            f"Documento generado automáticamente por el Sistema de Gestión de Eventos ARM — "
            f"{self.fecha_gen} | Página {doc.page} de {doc.pageCount if hasattr(doc, 'pageCount') else '?'}"
        )
        canvas.drawCentredString(letter[0] / 2, 1 * cm, txt)
        canvas.restoreState()


def _header(story, styles, evento):
    story.append(
        Table(
            [[Paragraph("LOGO", ParagraphStyle(name="logo", fontSize=8, alignment=TA_CENTER, backColor=colors.lightgrey)),
              Paragraph("<b>AGENCIA REGIONAL DE MOVILIDAD</b><br/><font size=8 color=grey>Sistema de Gestión de Eventos</font>",
                        styles["TituloARM"])]],
            colWidths=[2.5 * cm, 14 * cm],
        )
    )
    story.append(Spacer(1, 0.3 * cm))
    traza = Table(
        [[f"Código: {evento.get('codigo', 'N/A')}", f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}"]],
        colWidths=[8 * cm, 8.5 * cm],
    )
    traza.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 1, AZUL),
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#eff6ff")),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(traza)
    story.append(Spacer(1, 0.5 * cm))


def _build_pdf(story_fn, evento) -> bytes:
    buf = io.BytesIO()
    fecha_gen = datetime.now().strftime("%d/%m/%Y %H:%M")
    doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=MARGEN, rightMargin=MARGEN,
                          topMargin=MARGEN, bottomMargin=2 * cm)
    styles = _estilos()
    story = []
    _header(story, styles, evento)
    story_fn(story, styles, evento)
    doc.build(story, onFirstPage=_FooterCanvas(fecha_gen).on_page, onLaterPages=_FooterCanvas(fecha_gen).on_page)
    return buf.getvalue()


def _check(label, checked):
    return f"[{'X' if checked else ' '}] {label}"


def pdf_solicitud_evento(evento: dict) -> bytes:
    def body(story, styles, ev):
        story.append(Paragraph("FORMATO DE SOLICITUD DE EVENTO", styles["DocTitulo"]))
        story.append(Paragraph("<b>INFORMACIÓN GENERAL</b>", styles["NormalARM"]))
        info = [
            ["Dependencia solicitante:", ev.get("dependencia_solicitante") or ev.get("area") or "___",
             "Responsable ARM:", ev.get("responsable_arm") or "___"],
            ["Cargo:", ev.get("cargo_responsable") or "___", "Correo:", ev.get("correo_responsable") or "___"],
            ["Teléfono:", ev.get("telefono_responsable") or "___", "", ""],
        ]
        t = Table(info, colWidths=[4 * cm, 5 * cm, 3 * cm, 4.5 * cm])
        t.setStyle(TableStyle([("FONTNAME", (0, 0), (-1, -1), "Helvetica"), ("FONTSIZE", (0, 0), (-1, -1), 9), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
        story.append(t)
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("<b>INFORMACIÓN DEL EVENTO</b>", styles["NormalARM"]))
        story.append(Paragraph(f"Nombre: {ev.get('nombre', '')}", styles["NormalARM"]))
        story.append(Paragraph(f"Objetivo: {ev.get('objetivo') or '___'}", styles["NormalARM"]))
        story.append(Paragraph(f"Descripción: {ev.get('descripcion') or '___'}", styles["NormalARM"]))
        tipo = ev.get("tipo_actividad", "evento_institucional")
        tipos = ["mesa_trabajo", "comite", "capacitacion", "taller", "rueda_prensa", "evento_institucional", "rendicion_cuentas", "bienestar", "otro"]
        labels = ["Mesa de trabajo", "Comité", "Capacitación", "Taller", "Rueda de prensa", "Evento institucional", "Rendición de cuentas", "Bienestar", "Otro"]
        checks = "  ".join(_check(l, tipo == t) for t, l in zip(tipos, labels))
        story.append(Paragraph(f"Tipo de actividad: {checks}", styles["NormalARM"]))
        story.append(Paragraph(f"Fecha: {ev.get('fecha_evento') or '___'}  Hora inicio: {ev.get('hora_inicio', '08:00')}  Hora fin: {ev.get('hora_fin', '17:00')}", styles["NormalARM"]))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph("<b>LUGAR</b>", styles["NormalARM"]))
        mod = ev.get("modalidad", "presencial")
        story.append(Paragraph(f"Municipio: {ev.get('municipio', '___')}  Dirección: {ev.get('direccion') or '___'}", styles["NormalARM"]))
        story.append(Paragraph(f"Modalidad: {_check('Presencial', mod == 'presencial')}  {_check('Virtual', mod == 'virtual')}  {_check('Mixta', mod == 'mixta')}", styles["NormalARM"]))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph(f"<b>ASISTENTES</b> — Estimada: {ev.get('aforo_estimado', 0)}  Perfil: {ev.get('perfil_asistentes') or '___'}  Invitados: {ev.get('invitados_especiales') or '___'}", styles["NormalARM"]))
        story.append(Spacer(1, 0.2 * cm))
        story.append(Paragraph(f"<b>OBSERVACIONES / FACTURACIÓN:</b> {ev.get('notas_facturacion') or '___'}", styles["NormalARM"]))
        story.append(Spacer(1, 1 * cm))
        story.append(Paragraph("_______________________<br/>Firma Responsable ARM", styles["Firma"]))
    return _build_pdf(body, evento)


def pdf_solicitud_operador(evento: dict, items: list) -> bytes:
    def body(story, styles, ev):
        story.append(Paragraph("ACTA DE SOLICITUD DE SERVICIO LOGÍSTICO", styles["DocTitulo"]))
        story.append(Paragraph(f"No. {ev.get('codigo', '')}-SOL", styles["NormalARM"]))
        story.append(Paragraph(
            "Entre los suscritos, se deja constancia que la Agencia Regional de Movilidad solicitó "
            "al Operador Logístico la estructuración y cotización del siguiente evento:", styles["NormalARM"]))
        story.append(Spacer(1, 0.3 * cm))
        datos = [
            ["Nombre del evento:", ev.get("nombre", "")],
            ["Código:", ev.get("codigo", "")],
            ["Fecha:", str(ev.get("fecha_evento") or "___")],
            ["Lugar:", f"{ev.get('municipio', '')}, {ev.get('direccion') or ''}"],
            ["Asistentes estimados:", str(ev.get("aforo_estimado", 0))],
            ["Dependencia:", ev.get("dependencia_solicitante") or ev.get("area") or "___"],
            ["Responsable ARM:", ev.get("responsable_arm") or "___"],
        ]
        t = Table(datos, colWidths=[5 * cm, 11.5 * cm])
        t.setStyle(TableStyle([("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"), ("FONTSIZE", (0, 0), (-1, -1), 9)]))
        story.append(t)
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("<b>SERVICIOS REQUERIDOS:</b>", styles["NormalARM"]))
        rows = [["Categoría", "Ítem", "Cant.", "Especificaciones"]]
        for it in items:
            rows.append([
                CAT_NOMBRE.get(it.get("categoria"), it.get("categoria", "")),
                it.get("nombre", ""), str(it.get("cantidad", 1)), it.get("especificaciones") or "",
            ])
        if len(rows) == 1:
            rows.append(["—", "Sin ítems registrados", "—", "—"])
        tbl = Table(rows, colWidths=[3.5 * cm, 5 * cm, 1.5 * cm, 6.5 * cm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"), ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey), ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 0.5 * cm))
        story.append(Paragraph("Se solicita al Operador Logístico presentar la propuesta técnica y económica correspondiente.", styles["NormalARM"]))
        story.append(Spacer(1, 1 * cm))
        firmas = Table([["Supervisor ARM", "Representante Operador"], ["Nombre:", "Nombre:"], ["Cargo:", "Cargo:"], ["Fecha:", "Fecha:"]], colWidths=[8 * cm, 8.5 * cm])
        firmas.setStyle(TableStyle([("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"), ("FONTSIZE", (0, 0), (-1, -1), 9), ("LINEABOVE", (0, 1), (0, 1), 0.5, GRIS), ("LINEABOVE", (1, 1), (1, 1), 0.5, GRIS)]))
        story.append(firmas)
    return _build_pdf(body, evento)


def pdf_comparativo(evento: dict, cotizaciones: list, items: list) -> bytes:
    def body(story, styles, ev):
        story.append(Paragraph("CUADRO COMPARATIVO DE COTIZACIONES", styles["DocTitulo"]))
        story.append(Paragraph(f"Evento: {ev.get('nombre')}  Código: {ev.get('codigo')}", styles["NormalARM"]))
        provs = (cotizaciones + [{}, {}, {}])[:3]
        nombres = [c.get("proveedor_nombre") or f"Proveedor {i+1}" for i, c in enumerate(provs)]
        rec = next((c for c in cotizaciones if c.get("recomendado")), None)
        rows = [["Servicio", "Especificación"] + nombres + ["Recomendado"]]
        totales = [0.0, 0.0, 0.0]
        for it in items:
            precios = []
            rec_nom = "—"
            for i, c in enumerate(provs):
                ij = c.get("items_json") or []
                if isinstance(ij, str):
                    import json
                    ij = json.loads(ij) if ij else []
                match = next((x for x in ij if x.get("nombre") == it.get("nombre")), {})
                p = float(match.get("precio") or match.get("costo_unitario") or 0)
                precios.append(p)
                totales[i] += p
            if rec and rec.get("proveedor_nombre") in nombres:
                idx = nombres.index(rec["proveedor_nombre"])
                if precios[idx] == min(p for p in precios if p > 0) or rec.get("recomendado"):
                    rec_nom = rec["proveedor_nombre"]
            rows.append([it.get("nombre", ""), it.get("especificaciones") or ""] +
                        [formato_peso(p) for p in precios] + [rec_nom])
        rows.append(["TOTALES", ""] + [formato_peso(t) for t in totales] + [""])
        tbl = Table(rows, colWidths=[3.5 * cm, 3 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"), ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(tbl)
        just = rec.get("justificacion") if rec else ""
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph(f"<b>JUSTIFICACIÓN:</b> {just or 'Se recomienda la oferta que cumple especificaciones técnicas y mejor relación costo-beneficio.'}", styles["NormalARM"]))
        story.append(Spacer(1, 1 * cm))
        story.append(Paragraph("Supervisor ARM — Nombre: ___  Cargo: ___  Fecha: ___", styles["Firma"]))
    return _build_pdf(body, evento)


def pdf_orden_servicio(evento: dict, items: list, params: dict) -> bytes:
    def body(story, styles, ev):
        sub = sum(float(it.get("cantidad", 0)) * float(it.get("costo_unitario", 0)) for it in items)
        costo = calcular_costo_evento(sub, float(params.get("pct_intermediacion", 10)), float(params.get("pct_iva", 19)))
        story.append(Paragraph("ORDEN DE SERVICIO APROBADA", styles["DocTitulo"]))
        story.append(Paragraph(f"Número: {ev.get('codigo', '')}-OS", styles["NormalARM"]))
        story.append(Paragraph(f"Evento: {ev.get('nombre')}  Fecha: {ev.get('fecha_evento') or '___'}  Lugar: {ev.get('municipio', '')}", styles["NormalARM"]))
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("<b>DESGLOSE FINANCIERO APROBADO:</b>", styles["NormalARM"]))
        fin = [
            ["Subtotal ítems:", formato_peso(costo["subtotal_items"])],
            [f"Intermediación ({costo['pct_intermediacion']}%):", formato_peso(costo["intermediacion"])],
            ["Subtotal antes de IVA:", formato_peso(costo["base_iva"])],
            [f"IVA ({costo['pct_iva']}%):", formato_peso(costo["iva"])],
            ["TOTAL APROBADO:", formato_peso(costo["total"])],
        ]
        t = Table(fin, colWidths=[8 * cm, 5 * cm])
        t.setStyle(TableStyle([("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"), ("FONTSIZE", (0, 0), (-1, -1), 9), ("LINEABOVE", (0, -1), (-1, -1), 1, AZUL)]))
        story.append(t)
        story.append(Spacer(1, 0.3 * cm))
        rows = [["Categoría", "Ítem", "Cant.", "Valor"]]
        for it in items:
            val = float(it.get("cantidad", 0)) * float(it.get("costo_unitario", 0))
            rows.append([CAT_NOMBRE.get(it.get("categoria"), ""), it.get("nombre", ""), str(it.get("cantidad", 1)), formato_peso(val)])
        tbl = Table(rows, colWidths=[3.5 * cm, 5.5 * cm, 2 * cm, 3.5 * cm])
        tbl.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 8), ("GRID", (0, 0), (-1, -1), 0.5, colors.grey)]))
        story.append(tbl)
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("⚠ IMPORTANTE: El operador logístico NO debe iniciar actividades sin este documento firmado.", styles["NormalARM"]))
        story.append(Spacer(1, 0.8 * cm))
        story.append(Paragraph("Supervisor ARM — Nombre: ___  Cargo: ___  Fecha: ___", styles["Firma"]))
    return _build_pdf(body, evento)


def pdf_acta_ejecucion(evento: dict, items: list, etapa_extra: str = "") -> bytes:
    def body(story, styles, ev):
        story.append(Paragraph("ACTA DE EJECUCIÓN DEL EVENTO", styles["DocTitulo"]))
        story.append(Paragraph(f"Código: {ev.get('codigo')}", styles["NormalARM"]))
        story.append(Paragraph(f"Nombre: {ev.get('nombre')}  Fecha: {ev.get('fecha_evento') or '___'}  Lugar: {ev.get('municipio', '')}", styles["NormalARM"]))
        story.append(Paragraph(f"Asistencia estimada: {ev.get('aforo_estimado', 0)}", styles["NormalARM"]))
        if etapa_extra:
            story.append(Paragraph(f"Datos de ejecución: {etapa_extra}", styles["NormalARM"]))
        rows = [["Ítem", "¿Se prestó?", "Observaciones"]]
        for it in items:
            rows.append([it.get("nombre", ""), "Sí" if it.get("disponible") else "No", it.get("observaciones") or ""])
        tbl = Table(rows, colWidths=[6 * cm, 3 * cm, 7.5 * cm])
        tbl.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 8), ("GRID", (0, 0), (-1, -1), 0.5, colors.grey)]))
        story.append(tbl)
        story.append(Spacer(1, 0.5 * cm))
        story.append(Paragraph("Supervisor ARM _______________    Coordinador Operador _______________", styles["Firma"]))
    return _build_pdf(body, evento)


def pdf_acta_recibo(evento: dict, items: list, params: dict, etapa_extra: str = "") -> bytes:
    def body(story, styles, ev):
        sub = sum(float(it.get("cantidad", 0)) * float(it.get("costo_unitario", 0)) for it in items)
        costo = calcular_costo_evento(sub, float(params.get("pct_intermediacion", 10)), float(params.get("pct_iva", 19)))
        pagado = float(ev.get("valor_pagado") or costo["total"])
        story.append(Paragraph("ACTA DE RECIBO Y APROBACIÓN", styles["DocTitulo"]))
        story.append(Paragraph(f"Código: {ev.get('codigo')}  Evento: {ev.get('nombre')}", styles["NormalARM"]))
        vals = [
            ["Valor aprobado (OS):", formato_peso(costo["total"])],
            ["Valor ejecutado:", formato_peso(pagado)],
            ["Diferencia:", formato_peso(costo["total"] - pagado)],
        ]
        story.append(Table(vals, colWidths=[6 * cm, 5 * cm]))
        rows = [["Ítem", "Aprobado", "Ejecutado", "Cumplimiento", "Obs."]]
        for it in items:
            v = float(it.get("cantidad", 0)) * float(it.get("costo_unitario", 0))
            rows.append([it.get("nombre", ""), formato_peso(v), formato_peso(v), "Sí", it.get("observaciones") or ""])
        tbl = Table(rows, colWidths=[4 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm, 3 * cm])
        tbl.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 7), ("GRID", (0, 0), (-1, -1), 0.5, colors.grey)]))
        story.append(tbl)
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph("La Agencia Regional de Movilidad declara haber recibido a satisfacción los servicios prestados.", styles["NormalARM"]))
        story.append(Paragraph("⚠ NOTA: Requisito indispensable para el proceso de pago.", styles["NormalARM"]))
        if etapa_extra:
            story.append(Paragraph(f"Observaciones: {etapa_extra}", styles["NormalARM"]))
        story.append(Spacer(1, 0.5 * cm))
        story.append(Paragraph("Supervisor ARM ___  Director/a ARM ___  Coordinador Operador ___", styles["Firma"]))
    return _build_pdf(body, evento)


def pdf_brief_items(evento: dict, items: list) -> bytes:
    """Brief de ítems para entregar al operador (desde tab Ítems)."""
    def body(story, styles, ev):
        story.append(Paragraph("BRIEF DE REQUERIMIENTO — OPERADOR LOGÍSTICO", styles["DocTitulo"]))
        story.append(Paragraph(f"Evento: {ev.get('nombre')}  Código: {ev.get('codigo')}", styles["NormalARM"]))
        rows = [["Categoría", "Ítem", "Cant.", "Especificaciones", "Proveedor"]]
        for it in sorted(items, key=lambda x: x.get("categoria", "")):
            rows.append([
                CAT_NOMBRE.get(it.get("categoria"), ""), it.get("nombre", ""),
                str(it.get("cantidad", 1)), it.get("especificaciones") or "", it.get("proveedor") or "Operador",
            ])
        tbl = Table(rows, colWidths=[3 * cm, 4.5 * cm, 1.5 * cm, 5 * cm, 2.5 * cm])
        tbl.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), AZUL), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 8), ("GRID", (0, 0), (-1, -1), 0.5, colors.grey)]))
        story.append(tbl)
    return _build_pdf(body, evento)


GENERADORES = {
    1: ("Formato de Solicitud de Evento", pdf_solicitud_evento),
    3: ("Acta de Solicitud al Operador", lambda ev, items, cot, params, extra: pdf_solicitud_operador(ev, items)),
    5: ("Cuadro Comparativo", lambda ev, items, cot, params, extra: pdf_comparativo(ev, cot, items)),
    6: ("Orden de Servicio", lambda ev, items, cot, params, extra: pdf_orden_servicio(ev, items, params)),
    7: ("Acta de Ejecución", lambda ev, items, cot, params, extra: pdf_acta_ejecucion(ev, items, extra)),
    9: ("Acta de Recibo", lambda ev, items, cot, params, extra: pdf_acta_recibo(ev, items, params, extra)),
}


def generar_documento(num_etapa: int, evento: dict, items: list, cotizaciones: list, params: dict, extra: str = "") -> tuple:
    """Retorna (nombre_archivo, bytes_pdf)."""
    if num_etapa not in GENERADORES:
        raise ValueError("Etapa sin documento PDF.")
    nombre, fn = GENERADORES[num_etapa]
    if num_etapa == 1:
        pdf = fn(evento)
    else:
        pdf = fn(evento, items, cotizaciones, params, extra)
    fname = f"{evento.get('codigo', 'evento')}_{nombre.replace(' ', '_')}.pdf"
    return fname, pdf
