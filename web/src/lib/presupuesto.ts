import type { AppData, Evento, PresupuestoTriple } from "./types";
import { calcularCostoEvento, subtotalItems } from "./calculos";

export function presupuestoTriple(data: AppData, evento: Evento): PresupuestoTriple {
  const items = data.items.filter((i) => i.evento_id === evento.id);
  const comprometido = calcularCostoEvento(
    subtotalItems(items),
    data.parametros.pct_intermediacion,
    data.parametros.pct_iva
  ).total;
  const estimado = evento.presupuesto_estimado ?? 0;
  const ejecutado =
    evento.estado === "pagado" ? (evento.valor_pagado ?? comprometido) : 0;

  let desviacionPct = 0;
  if (estimado > 0 && comprometido > 0) {
    desviacionPct = Math.round(((comprometido - estimado) / estimado) * 100);
  }

  const semaforo: PresupuestoTriple["semaforo"] =
    estimado === 0
      ? comprometido > 0
        ? "amarillo"
        : "verde"
      : desviacionPct > 15
        ? "rojo"
        : desviacionPct > 5
          ? "amarillo"
          : "verde";

  return { estimado, comprometido, ejecutado, desviacionPct, semaforo };
}

export function sumaEstimadosInversion(data: AppData): number {
  return data.eventos
    .filter((e) => e.tipo_gasto === "inversion" || (e.presupuesto_estimado > 0 && e.tipo_gasto !== "funcionamiento"))
    .reduce((s, e) => s + (e.presupuesto_estimado ?? 0), 0);
}

export function resumenContratoTriple(data: AppData) {
  let comprometido = 0;
  let ejecutado = 0;
  let estimadoMatriz = 0;

  data.eventos.forEach((ev) => {
    const t = presupuestoTriple(data, ev);
    comprometido += t.comprometido;
    ejecutado += t.ejecutado;
    estimadoMatriz += ev.presupuesto_estimado ?? 0;
  });

  const licitacion = data.parametros.presupuesto_total;
  const brechaMatriz = licitacion - estimadoMatriz;

  return {
    licitacion,
    estimadoMatriz,
    brechaMatriz,
    comprometido,
    ejecutado,
    disponible: licitacion - comprometido,
    sumaInversionExplicita: sumaEstimadosInversion(data),
  };
}
