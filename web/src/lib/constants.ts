export const ESTADO_LABEL: Record<string, string> = {
  borrador: "Borrador",
  solicitado: "Solicitado",
  en_cotizacion: "En cotización",
  aprobado: "Aprobado",
  en_ejecucion: "En ejecución",
  ejecutado: "Ejecutado",
  pagado: "Pagado",
  cancelado: "Cancelado",
};

export const ESTADO_COLOR: Record<string, string> = {
  borrador: "bg-gray-100 text-gray-700 border-gray-200",
  solicitado: "bg-blue-50 text-blue-700 border-blue-200",
  en_cotizacion: "bg-violet-50 text-violet-700 border-violet-200",
  aprobado: "bg-emerald-50 text-emerald-700 border-emerald-200",
  en_ejecucion: "bg-orange-50 text-orange-700 border-orange-200",
  ejecutado: "bg-cyan-50 text-cyan-700 border-cyan-200",
  pagado: "bg-green-50 text-green-800 border-green-300",
  cancelado: "bg-red-50 text-red-700 border-red-200",
};

export const PIPELINE_COLUMNS: { key: string; label: string; estados: string[] }[] = [
  { key: "borrador", label: "Planeación", estados: ["borrador", "solicitado"] },
  { key: "cotizacion", label: "Cotización", estados: ["en_cotizacion"] },
  { key: "aprobado", label: "Aprobado", estados: ["aprobado"] },
  { key: "ejecucion", label: "Ejecución", estados: ["en_ejecucion", "ejecutado"] },
  { key: "pagado", label: "Pagado", estados: ["pagado"] },
];

export const ETAPAS_NOMBRES = [
  "Solicitud de evento",
  "Radicado interno",
  "Solicitud al operador",
  "Recepción de cotizaciones",
  "Comparativo de cotizaciones",
  "Aprobación / Orden de servicio",
  "Ejecución del evento",
  "Carga de evidencias",
  "Acta de recibo y aprobación",
  "Registro de pago",
];

/** Qué hace el usuario en cada etapa */
export const ETAPAS_ACCION: Record<number, { hint: string; boton: string; doc?: string }> = {
  1: { hint: "Revisa y confirma los datos del evento antes de radicar.", boton: "Confirmar solicitud", doc: "Formato de Solicitud" },
  2: { hint: "Registra el número y fecha de radicado interno.", boton: "Registrar radicado" },
  3: { hint: "Define los ítems/servicios que le pides al operador logístico.", boton: "Enviar solicitud al operador", doc: "Acta de Solicitud" },
  4: { hint: "Marca las 3 cotizaciones recibidas del operador.", boton: "Confirmar cotizaciones recibidas" },
  5: { hint: "Compara las 3 ofertas y selecciona la recomendada.", boton: "Aprobar comparativo", doc: "Cuadro Comparativo" },
  6: { hint: "Revisa el costo aprobado e emite la orden de servicio.", boton: "Emitir orden de servicio", doc: "Orden de Servicio" },
  7: { hint: "Registra asistencia real, novedades y servicios prestados.", boton: "Registrar ejecución", doc: "Acta de Ejecución" },
  8: { hint: "Adjunta links o descripción de fotos y soportes.", boton: "Guardar evidencias" },
  9: { hint: "Verifica cumplimiento por ítem y aprueba el recibo.", boton: "Firmar acta de recibo", doc: "Acta de Recibo" },
  10: { hint: "Registra el pago al operador logístico.", boton: "Registrar pago" },
};

export const CATEGORIAS = [
  { id: "logistica", label: "Logística" },
  { id: "audiovisual", label: "Audiovisual" },
  { id: "talento_humano", label: "Talento humano" },
  { id: "alimentacion", label: "Alimentación" },
  { id: "espacios", label: "Espacios" },
  { id: "material_pop", label: "Material POP" },
  { id: "otros", label: "Otros" },
];
