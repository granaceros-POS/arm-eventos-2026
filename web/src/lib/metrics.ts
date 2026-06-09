import type { AppData, Evento, Linea } from "./types";
import { calcularCostoEvento, subtotalItems, formatoPeso } from "./calculos";
import { etapasCompletadas, proximaEtapa } from "./store";
import { cumplimientoExpediente } from "./expediente";

export type Semáforo = "verde" | "amarillo" | "rojo";

export function costoEvento(data: AppData, eventoId: number): number {
  const items = data.items.filter((i) => i.evento_id === eventoId);
  return calcularCostoEvento(
    subtotalItems(items),
    data.parametros.pct_intermediacion,
    data.parametros.pct_iva
  ).total;
}

export function presupuestoPorLinea(data: AppData, linea: Linea) {
  const eventos = data.eventos.filter((e) => e.linea_id === linea.id);
  let comprometido = 0;
  let ejecutado = 0;
  let estimado = 0;
  eventos.forEach((ev) => {
    const total = costoEvento(data, ev.id);
    comprometido += total;
    estimado += ev.presupuesto_estimado ?? 0;
    if (["ejecutado", "pagado"].includes(ev.estado)) ejecutado += ev.valor_pagado ?? total;
  });
  const disponible = linea.presupuesto_asignado - comprometido;
  const pct = linea.presupuesto_asignado > 0 ? (comprometido / linea.presupuesto_asignado) * 100 : 0;
  const semaforo: Semáforo = pct > 95 ? "rojo" : pct > 80 ? "amarillo" : "verde";
  return { estimado, comprometido, ejecutado, disponible, pct, semaforo, eventos: eventos.length };
}

export function semaforoContrato(data: AppData) {
  let comprometido = 0;
  data.eventos.forEach((ev) => {
    comprometido += costoEvento(data, ev.id);
  });
  const total = data.parametros.presupuesto_total;
  const pct = (comprometido / total) * 100;
  const semaforo: Semáforo = pct > 95 ? "rojo" : pct > 85 ? "amarillo" : "verde";
  return { comprometido, total, disponible: total - comprometido, pct, semaforo };
}

export type Riesgo = {
  evento: Evento;
  tipo: string;
  mensaje: string;
  severidad: "alta" | "media";
};

export function riesgosSemana(data: AppData): Riesgo[] {
  const hoy = new Date();
  const en14 = new Date(hoy);
  en14.setDate(en14.getDate() + 14);
  const riesgos: Riesgo[] = [];

  data.eventos.forEach((ev) => {
    if (!ev.fecha_evento || ev.estado === "pagado" || ev.estado === "cancelado") return;
    const fecha = new Date(ev.fecha_evento + "T12:00:00");
    if (fecha > en14) return;
    const done = etapasCompletadas(data, ev.id);
    if (done < 6) {
      riesgos.push({
        evento: ev,
        tipo: "sin_os",
        mensaje: `Faltan ${6 - done} pasos para orden de servicio · evento en ${ev.fecha_evento}`,
        severidad: done < 3 ? "alta" : "media",
      });
    } else if (done < 9 && fecha <= hoy) {
      riesgos.push({
        evento: ev,
        tipo: "post_evento",
        mensaje: "Evento ya ocurrió sin acta de recibo",
        severidad: "alta",
      });
    }
    if (done >= 2 && !ev.numero_radicado) {
      riesgos.push({
        evento: ev,
        tipo: "sin_radicado",
        mensaje: "Paso 2 completado sin número de radicado",
        severidad: "media",
      });
    }
  });

  return riesgos.sort((a, b) => (a.severidad === "alta" ? -1 : 1));
}

export type EventoCalendario = {
  evento: Evento;
  diasRestantes: number;
  cumplimiento: number;
};

export function calendario60Dias(data: AppData): EventoCalendario[] {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limite = new Date(hoy);
  limite.setDate(limite.getDate() + 60);

  return data.eventos
    .filter((ev) => ev.fecha_evento)
    .map((ev) => {
      const fecha = new Date(ev.fecha_evento! + "T12:00:00");
      const diasRestantes = Math.ceil((fecha.getTime() - hoy.getTime()) / 86400000);
      return {
        evento: ev,
        diasRestantes,
        cumplimiento: cumplimientoExpediente(data, ev),
      };
    })
    .filter((e) => e.diasRestantes >= 0 && e.diasRestantes <= 60)
    .sort((a, b) => a.diasRestantes - b.diasRestantes);
}

export function eventosPorResponsable(data: AppData, responsable: string) {
  if (!responsable || responsable === "Todos") return data.eventos;
  const q = responsable.toLowerCase();
  return data.eventos.filter((e) => (e.responsable_arm ?? "").toLowerCase().includes(q));
}

export function misPendientes(data: AppData, responsable: string) {
  return eventosPorResponsable(data, responsable)
    .map((ev) => {
      const next = proximaEtapa(data, ev.id);
      if (!next) return null;
      const done = etapasCompletadas(data, ev.id);
      if (done >= 10) return null;
      return { ev, next, done };
    })
    .filter(Boolean) as { ev: Evento; next: { numero: number; nombre: string }; done: number }[];
}

export { formatoPeso };
