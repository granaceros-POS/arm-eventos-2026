# -*- coding: utf-8 -*-
"""Reglas de costeo del operador logístico ARM."""


def calcular_costo_evento(subtotal_items: float, pct_intermediacion: float, pct_iva: float) -> dict:
    """
    Fórmula de costeo del operador logístico ARM.
    Orden exacto de la cotización:

    1. subtotal_items    = suma de (cantidad × costo_unitario) por cada ítem
    2. intermediacion    = subtotal_items × (pct_intermediacion / 100)
    3. base_iva          = subtotal_items + intermediacion
    4. iva               = base_iva × (pct_iva / 100)
    5. total_con_iva     = base_iva + iva
    """
    intermediacion = subtotal_items * (pct_intermediacion / 100)
    base_iva = subtotal_items + intermediacion
    iva = base_iva * (pct_iva / 100)
    total = base_iva + iva
    return {
        "subtotal_items": round(subtotal_items, 0),
        "intermediacion": round(intermediacion, 0),
        "pct_intermediacion": pct_intermediacion,
        "base_iva": round(base_iva, 0),
        "iva": round(iva, 0),
        "pct_iva": pct_iva,
        "total": round(total, 0),
    }


def formato_peso(valor: float) -> str:
    """Formatea un número como peso colombiano: $1.361.000.000"""
    try:
        return f"${float(valor):,.0f}".replace(",", ".")
    except (TypeError, ValueError):
        return "$0"


def pct_del_presupuesto(total_evento: float, presupuesto_total: float) -> float:
    if presupuesto_total == 0:
        return 0
    return round((total_evento / presupuesto_total) * 100, 2)


def subtotal_items(items: list) -> float:
    total = 0.0
    for it in items:
        try:
            total += float(it.get("cantidad") or 0) * float(it.get("costo_unitario") or 0)
        except (TypeError, ValueError):
            pass
    return total


CATEGORIAS = [
    ("logistica", "Logística"),
    ("audiovisual", "Audiovisual"),
    ("talento_humano", "Talento humano"),
    ("alimentacion", "Alimentación"),
    ("espacios", "Espacios"),
    ("material_pop", "Material POP"),
    ("otros", "Otros"),
]
CAT_NOMBRE = {k: v for k, v in CATEGORIAS}
NOMBRE_CAT = {v: k for k, v in CATEGORIAS}

ETAPAS_DEF = [
    (1, "Solicitud de evento", "Formato de Solicitud de Evento", True),
    (2, "Radicado interno", None, False),
    (3, "Solicitud al operador", "Acta de Solicitud al Operador", True),
    (4, "Recepción de cotizaciones", None, False),
    (5, "Comparativo de cotizaciones", "Cuadro Comparativo", True),
    (6, "Aprobación / Orden de servicio", "Orden de Servicio", True),
    (7, "Ejecución del evento", "Acta de Ejecución", True),
    (8, "Carga de evidencias", None, False),
    (9, "Acta de recibo y aprobación", "Acta de Recibo", True),
    (10, "Registro de pago", None, False),
]

ESTADO_COLORES = {
    "borrador": "#6b7280",
    "solicitado": "#1a56db",
    "en_cotizacion": "#7e3af2",
    "aprobado": "#057a55",
    "en_ejecucion": "#ff5a1f",
    "ejecutado": "#0e7490",
    "pagado": "#046c4e",
    "cancelado": "#dc2626",
}

TIPOS_ACTIVIDAD = [
    "mesa_trabajo", "comite", "capacitacion", "taller", "rueda_prensa",
    "evento_institucional", "rendicion_cuentas", "bienestar", "material_pop", "otro",
]

SERVICIOS_CHECKLIST = [
    "salon", "sonido", "pantalla", "video_beam", "streaming", "fotografia", "video",
    "escarapelas", "material_pop", "transporte", "hospedaje", "refrigerios", "almuerzo",
    "cena", "estacion_cafe", "convocatoria", "certificados", "memorias", "otro",
]
