import type { AppData, Evento } from "./types";
import { etapasCompletadas } from "./store";

export type DocExpediente = {
  id: string;
  label: string;
  etapa?: number;
  tipo: "pdf" | "campo";
};

export const DOCUMENTOS_EXPEDIENTE: DocExpediente[] = [
  { id: "solicitud", label: "Formato de Solicitud de Evento", etapa: 1, tipo: "pdf" },
  { id: "radicado", label: "Radicado interno", etapa: 2, tipo: "campo" },
  { id: "solicitud_operador", label: "Acta de Solicitud al Operador", etapa: 3, tipo: "pdf" },
  { id: "comparativo", label: "Cuadro Comparativo de Cotizaciones", etapa: 5, tipo: "pdf" },
  { id: "orden_servicio", label: "Orden de Servicio", etapa: 6, tipo: "pdf" },
  { id: "acta_ejecucion", label: "Acta de Ejecución", etapa: 7, tipo: "pdf" },
  { id: "acta_recibo", label: "Acta de Recibo", etapa: 9, tipo: "pdf" },
  { id: "pago", label: "Soporte de pago", etapa: 10, tipo: "campo" },
];

export type EstadoDoc = "ok" | "pendiente" | "bloqueado";

export function estadoDocumento(data: AppData, evento: Evento, doc: DocExpediente): EstadoDoc {
  if (!doc.etapa) return "bloqueado";
  const done = etapasCompletadas(data, evento.id);
  if (done < doc.etapa) return doc.etapa === done + 1 ? "pendiente" : "bloqueado";

  if (doc.id === "radicado") return evento.numero_radicado ? "ok" : "pendiente";
  if (doc.id === "pago") return evento.referencia_pago && evento.fecha_pago ? "ok" : "pendiente";
  return "ok";
}

export function cumplimientoExpediente(data: AppData, evento: Evento): number {
  const estados = DOCUMENTOS_EXPEDIENTE.map((d) => estadoDocumento(data, evento, d));
  const ok = estados.filter((s) => s === "ok").length;
  return Math.round((ok / DOCUMENTOS_EXPEDIENTE.length) * 100);
}

export function cumplimientoPromedio(data: AppData): number {
  if (data.eventos.length === 0) return 0;
  const sum = data.eventos.reduce((acc, ev) => acc + cumplimientoExpediente(data, ev), 0);
  return Math.round(sum / data.eventos.length);
}

export const ETAPA_PDF: Record<number, number> = {
  1: 1,
  3: 3,
  5: 5,
  6: 6,
  7: 7,
  9: 9,
};
