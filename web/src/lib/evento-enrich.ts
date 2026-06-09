import type { Evento, TipoEventoConteo, TipoGasto } from "./types";
import type { EventoTemplate } from "./seed-events";
import { inferirMetadataEjecucion } from "./ejecucion";
import { requerimientosSugeridos } from "./requerimientos";

const FUNCIONAMIENTO_KEYWORDS = [
  "día del servidor", "sgsst", "familia arm", "halloween", "cierre de gestión",
  "vacaciones", "novenas", "cumpleaños", "regalos niños", "capacitación general",
  "pop funcionamiento",
];

function parsePaquete(nombre: string): { tipo: TipoEventoConteo; cantidad?: number } {
  const n = nombre.toLowerCase();
  const m = n.match(/(\d+)[\s–-]+(\d+)?\s*(eventos|mesas|puntos)/);
  if (m) {
    const max = m[2] ? Math.max(Number(m[1]), Number(m[2])) : Number(m[1]);
    return { tipo: "paquete", cantidad: max };
  }
  if (n.includes("9 mesas")) return { tipo: "paquete", cantidad: 9 };
  if (n.includes("3 desayunos") || n.includes("desayunos estrategia")) return { tipo: "paquete", cantidad: 3 };
  if (n.includes("4 mesas")) return { tipo: "paquete", cantidad: 4 };
  if (n.includes("14 puntos")) return { tipo: "paquete", cantidad: 14 };
  if (n.includes("2 eventos")) return { tipo: "paquete", cantidad: 2 };
  return { tipo: "unitario" };
}

function inferirTipoGasto(tpl: Pick<EventoTemplate, "nombre" | "presupuesto_estimado">, linea: string): TipoGasto {
  if (linea.includes("Bolsa flexible")) return "contingencia";
  const n = tpl.nombre.toLowerCase();
  if (FUNCIONAMIENTO_KEYWORDS.some((k) => n.includes(k))) return "funcionamiento";
  if ((tpl.presupuesto_estimado ?? 0) === 0 && linea.includes("Cultura")) return "funcionamiento";
  return "inversion";
}

export function enrichEventoFromTemplate(
  tpl: EventoTemplate,
  id: number,
  lineaId: number,
  lineaNombre: string,
  estadoFromPasos: Evento["estado"]
): Evento {
  const meta = inferirMetadataEjecucion(lineaNombre, tpl.nombre);
  const paq = parsePaquete(tpl.nombre);
  const tipoAct = tpl.tipo_actividad ?? meta.tipo_actividad ?? "evento_institucional";
  const pasos = tpl.pasosCompletados ?? 0;

  return {
    id,
    codigo: `ARM-OPE-2026-${String(id).padStart(3, "0")}`,
    nombre: tpl.nombre,
    linea_id: lineaId,
    area: tpl.area,
    dependencia_solicitante: tpl.area,
    responsable_arm: tpl.responsable_arm,
    fecha_evento: tpl.fecha_evento,
    hora_inicio: tpl.hora_inicio,
    hora_fin: tpl.hora_fin,
    municipio: tpl.municipio,
    descripcion: tpl.descripcion,
    objetivo: tpl.objetivo,
    presupuesto_estimado: tpl.presupuesto_estimado ?? 0,
    prioridad: tpl.prioridad,
    modalidad: "presencial",
    aforo_estimado: tpl.aforo_estimado,
    tipo_actividad: tipoAct,
    tipo_gasto: inferirTipoGasto(tpl, lineaNombre),
    tipo_conteo: paq.tipo,
    cantidad_planeada: paq.cantidad,
    cantidad_ejecutada:
      pasos >= 7 && paq.cantidad ? Math.min(paq.cantidad, Math.max(1, Math.ceil(paq.cantidad * 0.4))) : 0,
    publico_objetivo: meta.publico_objetivo,
    alcance_esperado: meta.alcance_esperado,
    ventana_temporal: meta.ventana_temporal,
    servicios_requeridos: requerimientosSugeridos(tipoAct),
    estado: estadoFromPasos,
    ...(pasos >= 2 && !tpl.nombre.includes("POP")
      ? { numero_radicado: `RAD-2026-${String(id).padStart(4, "0")}`, fecha_radicado: "2026-03-01" }
      : {}),
  };
}

export function normalizeEvento(ev: Evento, lineaNombre: string): Evento {
  const parsed = parsePaquete(ev.nombre);
  const meta = inferirMetadataEjecucion(lineaNombre, ev.nombre);
  return {
    ...ev,
    tipo_conteo: ev.tipo_conteo ?? parsed.tipo,
    cantidad_planeada: ev.cantidad_planeada ?? parsed.cantidad,
    cantidad_ejecutada: ev.cantidad_ejecutada ?? 0,
    tipo_gasto:
      ev.tipo_gasto ??
      inferirTipoGasto({ nombre: ev.nombre, presupuesto_estimado: ev.presupuesto_estimado }, lineaNombre),
    servicios_requeridos: ev.servicios_requeridos ?? requerimientosSugeridos(ev.tipo_actividad),
    publico_objetivo: ev.publico_objetivo ?? meta.publico_objetivo,
    alcance_esperado: ev.alcance_esperado ?? meta.alcance_esperado,
    ventana_temporal: ev.ventana_temporal ?? meta.ventana_temporal,
    dependencia_solicitante: ev.dependencia_solicitante ?? ev.area,
    evidencias_urls: ev.evidencias_urls ?? [],
  };
}
