import type { AppData, Evento } from "./types";
import { presupuestoTriple } from "./presupuesto";
import { cumplimientoExpediente } from "./expediente";
import { etapasCompletadas, proximaEtapa } from "./store";

export type EtiquetaEvento = {
  id: string;
  label: string;
  detalle: string;
  severidad: "alta" | "media" | "baja";
};

export function etiquetasEvento(data: AppData, ev: Evento): EtiquetaEvento[] {
  const tags: EtiquetaEvento[] = [];
  if (ev.estado === "pagado" || ev.estado === "cancelado") return tags;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const done = etapasCompletadas(data, ev.id);
  const triple = presupuestoTriple(data, ev);
  const exp = cumplimientoExpediente(data, ev);

  if (!ev.fecha_evento) {
    tags.push({
      id: "sin-fecha",
      label: "Sin fecha",
      detalle: "Definir fecha del evento en paso 1.",
      severidad: "media",
    });
  }

  if (done >= 2 && !ev.numero_radicado?.trim()) {
    tags.push({
      id: "sin-radicado",
      label: "Sin radicado",
      detalle: "Paso 2 completado sin número de radicado.",
      severidad: "media",
    });
  }

  if (ev.presupuesto_estimado > 0 && triple.comprometido > 0 && triple.desviacionPct > 15) {
    tags.push({
      id: "desv",
      label: `Desv. +${triple.desviacionPct}%`,
      detalle: `Comprometido supera estimado en ${triple.desviacionPct}%.`,
      severidad: "alta",
    });
  }

  if (ev.tipo_conteo === "paquete" && ev.cantidad_planeada) {
    const ej = ev.cantidad_ejecutada ?? 0;
    if (ej < ev.cantidad_planeada) {
      tags.push({
        id: "paquete",
        label: `Paquete ${ej}/${ev.cantidad_planeada}`,
        detalle: `${ev.cantidad_planeada - ej} actividad(es) pendiente(s) en el paquete.`,
        severidad: ej === 0 ? "alta" : "media",
      });
    }
  }

  if (ev.fecha_evento) {
    const fecha = new Date(ev.fecha_evento + "T12:00:00");
    const dias = Math.ceil((fecha.getTime() - hoy.getTime()) / 86400000);

    if (dias <= 14 && dias >= 0 && done < 6) {
      tags.push({
        id: "sin-os",
        label: dias <= 7 ? `OS urgente · ${dias}d` : `Falta OS · ${dias}d`,
        detalle: `Evento en ${dias} días y solo ${done}/10 pasos (falta orden de servicio).`,
        severidad: dias <= 7 ? "alta" : "media",
      });
    }

    if (dias < 0 && done < 9) {
      tags.push({
        id: "post",
        label: "Sin cierre",
        detalle: "Evento ya ocurrió sin acta de recibo (paso 9).",
        severidad: "alta",
      });
    }
  }

  if (done >= 7 && exp < 75) {
    tags.push({
      id: "doc",
      label: `Doc. ${exp}%`,
      detalle: `Expediente al ${exp}% — se requiere 75% para pago.`,
      severidad: exp < 50 ? "alta" : "media",
    });
  }

  if (done >= 9 && !ev.referencia_pago) {
    tags.push({
      id: "sin-pago",
      label: "Sin pago",
      detalle: "Acta lista; falta registrar pago (paso 10).",
      severidad: "media",
    });
  }

  const orden = { alta: 0, media: 1, baja: 2 };
  return tags.sort((a, b) => orden[a.severidad] - orden[b.severidad]);
}

export type FilaSeguimiento = {
  evento: Evento;
  estimado: number;
  comprometido: number;
  ejecutado: number;
  desviacionPct: number;
  expedientePct: number;
  pasosDone: number;
  proximaAccion: string;
  diasAlEvento: number | null;
  etiquetas: EtiquetaEvento[];
};

export function tablaSeguimiento(data: AppData): FilaSeguimiento[] {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  return data.eventos.map((ev) => {
    const triple = presupuestoTriple(data, ev);
    const next = proximaEtapa(data, ev.id);
    const done = etapasCompletadas(data, ev.id);
    let dias: number | null = null;
    if (ev.fecha_evento) {
      const f = new Date(ev.fecha_evento + "T12:00:00");
      dias = Math.ceil((f.getTime() - hoy.getTime()) / 86400000);
    }
    return {
      evento: ev,
      estimado: triple.estimado,
      comprometido: triple.comprometido,
      ejecutado: triple.ejecutado,
      desviacionPct: triple.desviacionPct,
      expedientePct: cumplimientoExpediente(data, ev),
      pasosDone: done,
      proximaAccion: done >= 10 ? "Cerrado" : next ? `Paso ${next.numero}: ${next.nombre}` : "—",
      diasAlEvento: dias,
      etiquetas: etiquetasEvento(data, ev),
    };
  });
}

export function exportSeguimientoCsv(filas: FilaSeguimiento[]): string {
  const header = "Codigo;Evento;Estimado;Comprometido;Ejecutado;Desviacion%;Expediente%;Pasos;Etiquetas;Proxima accion;Dias al evento";
  const rows = filas.map((f) =>
    [
      f.evento.codigo,
      `"${f.evento.nombre.replace(/"/g, "'")}"`,
      f.estimado,
      f.comprometido,
      f.ejecutado,
      f.desviacionPct,
      f.expedientePct,
      f.pasosDone,
      `"${f.etiquetas.map((t) => t.label).join(", ")}"`,
      `"${f.proximaAccion}"`,
      f.diasAlEvento ?? "",
    ].join(";")
  );
  return [header, ...rows].join("\n");
}
