import type { AppData, Evento, Item, Etapa, Cotizacion, RolUsuario } from "./types";
import { ETAPAS_NOMBRES } from "./constants";
import { EVENTOS_TEMPLATES, ITEMS_LANZAMIENTO_LIGA, LINEAS_SEED } from "./seed-events";
import { enrichEventoFromTemplate, normalizeEvento } from "./evento-enrich";
import { registrarAuditoria } from "./auditoria";
import { cumplimientoExpediente } from "./expediente";

const STORAGE_KEY = "arm-eventos-v3";

function crearEtapas(eventoId: number, startId: number): Etapa[] {
  return ETAPAS_NOMBRES.map((nombre, i) => ({
    id: startId + i,
    evento_id: eventoId,
    numero: i + 1,
    nombre,
    estado: "pendiente" as const,
  }));
}

function estadoFromPasos(n: number): Evento["estado"] {
  if (n >= 10) return "pagado";
  if (n >= 9) return "ejecutado";
  if (n >= 7) return "en_ejecucion";
  if (n >= 6) return "aprobado";
  if (n >= 4) return "en_cotizacion";
  if (n >= 2) return "solicitado";
  return "borrador";
}

export function seedData(): AppData {
  const lineas = LINEAS_SEED.map((l, i) => ({ ...l, id: i + 1 }));
  const lineaMap = Object.fromEntries(lineas.map((l) => [l.nombre, l.id]));

  const eventos: Evento[] = EVENTOS_TEMPLATES.map((tpl, idx) => {
    const id = idx + 1;
    const lineaNombre = tpl.linea;
    const pasos = tpl.pasosCompletados ?? 0;
    return enrichEventoFromTemplate(tpl, id, lineaMap[lineaNombre] ?? 1, lineaNombre, estadoFromPasos(pasos));
  });

  let itemId = 1;
  const items: Item[] = [];
  eventos.forEach((ev) => {
    if (ev.nombre.includes("Lanzamiento Liga")) {
      ITEMS_LANZAMIENTO_LIGA.forEach((it) => {
        items.push({ ...it, id: itemId++, evento_id: ev.id });
      });
    }
  });

  let etapaId = 1;
  const etapas: Etapa[] = eventos.flatMap((ev) => {
    const tpl = EVENTOS_TEMPLATES[ev.id - 1];
    const completadas = tpl?.pasosCompletados ?? 0;
    const batch = crearEtapas(ev.id, etapaId);
    etapaId += batch.length;
    batch.forEach((e, i) => {
      if (i < completadas) {
        e.estado = "completado";
        e.fecha_completado = new Date(2026, 2, i + 1).toISOString();
      }
    });
    return batch;
  });

  const data: AppData = {
    parametros: { presupuesto_total: 1361000000, pct_intermediacion: 10, pct_iva: 19, edit_pin: "2026" },
    lineas,
    eventos,
    items,
    cotizaciones: [],
    etapas,
    auditoria: [{ id: 1, accion: "seed", detalle: "Carga inicial 34 eventos ARM 2026 (v3)", ts: new Date().toISOString() }],
    nextEventoId: eventos.length + 1,
    nextItemId: itemId,
    nextEtapaId: etapaId,
    nextCotizacionId: 1,
    nextAuditoriaId: 2,
  };

  return data;
}

function normalizeData(data: AppData): AppData {
  const lineaNombreById = Object.fromEntries((data.lineas ?? []).map((l) => [l.id, l.nombre]));
  return {
    ...data,
    cotizaciones: data.cotizaciones ?? [],
    auditoria: data.auditoria ?? [],
    nextCotizacionId: data.nextCotizacionId ?? 1,
    nextAuditoriaId: data.nextAuditoriaId ?? 1,
    items: (data.items ?? []).map((it) => ({
      ...it,
      cumplimiento: it.cumplimiento ?? "si",
    })),
    eventos: (data.eventos ?? []).map((ev) =>
      normalizeEvento(ev, lineaNombreById[ev.linea_id] ?? "")
    ),
  };
}

export function normalizeDataFromApi(data: AppData): AppData {
  return normalizeData(data);
}

export function loadData(): AppData {
  if (typeof window === "undefined") return seedData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeData(JSON.parse(raw) as AppData);
    const legacy = localStorage.getItem("arm-eventos-v2");
    if (legacy) {
      const migrated = normalizeData(JSON.parse(legacy) as AppData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    /* ignore */
  }
  const data = seedData();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function updateEvento(data: AppData, id: number, patch: Partial<Evento>): AppData {
  return {
    ...data,
    eventos: data.eventos.map((e) => (e.id === id ? { ...e, ...patch } : e)),
  };
}

export function addEvento(data: AppData, ev: Omit<Evento, "id" | "codigo">): AppData {
  const id = data.nextEventoId;
  const codigo = `ARM-OPE-2026-${String(id).padStart(3, "0")}`;
  const etapas = crearEtapas(id, data.nextEtapaId);
  let next = {
    ...data,
    eventos: [...data.eventos, { ...ev, id, codigo }],
    etapas: [...data.etapas, ...etapas],
    nextEventoId: id + 1,
    nextEtapaId: data.nextEtapaId + 10,
  };
  next = registrarAuditoria(next, { accion: "crear_evento", detalle: codigo, evento_id: id });
  return next;
}

export function saveItems(data: AppData, eventoId: number, items: Omit<Item, "id" | "evento_id">[]): AppData {
  const filtered = data.items.filter((i) => i.evento_id !== eventoId);
  let nextId = data.nextItemId;
  const nuevos = items.map((it) => ({ ...it, id: nextId++, evento_id: eventoId }));
  return { ...data, items: [...filtered, ...nuevos], nextItemId: nextId };
}

export function saveCotizaciones(data: AppData, eventoId: number, cots: Omit<Cotizacion, "id" | "evento_id">[]): AppData {
  const filtered = data.cotizaciones.filter((c) => c.evento_id !== eventoId);
  let nextId = data.nextCotizacionId;
  const nuevos = cots.map((c) => ({ ...c, id: nextId++, evento_id: eventoId }));
  return { ...data, cotizaciones: [...filtered, ...nuevos], nextCotizacionId: nextId };
}

export function listarCotizaciones(data: AppData, eventoId: number): Cotizacion[] {
  const cots = data.cotizaciones.filter((c) => c.evento_id === eventoId).sort((a, b) => a.numero - b.numero);
  while (cots.length < 3) {
    cots.push({
      id: -cots.length,
      evento_id: eventoId,
      numero: cots.length + 1,
      proveedor_nombre: "",
      total: 0,
      items: [],
      recibida: false,
      recomendado: false,
    });
  }
  return cots.slice(0, 3);
}

export function validarEtapa(data: AppData, eventoId: number, numero: number): string | null {
  const evento = data.eventos.find((e) => e.id === eventoId);
  if (!evento) return "Evento no encontrado.";

  if (numero === 3 && !evento.numero_radicado?.trim()) {
    return "Registra el radicado interno (paso 2) antes de solicitar al operador.";
  }

  if (numero === 10) {
    const etapa9 = data.etapas.find((e) => e.evento_id === eventoId && e.numero === 9);
    if (etapa9?.estado !== "completado") {
      return "Completa el acta de recibo (paso 9) antes de registrar el pago.";
    }
    const exp = cumplimientoExpediente(data, evento);
    if (exp < 75) {
      return `Expediente documental al ${exp}%. Se requiere al menos 75% antes del pago.`;
    }
  }

  if (numero === 3) {
    const etapa2 = data.etapas.find((e) => e.evento_id === eventoId && e.numero === 2);
    if (etapa2?.estado !== "completado") {
      return "Completa el radicado interno (paso 2) primero.";
    }
  }

  return null;
}

export function puedeCompletarEtapa(data: AppData, eventoId: number, numero: number): boolean {
  if (validarEtapa(data, eventoId, numero)) return false;
  const etapas = data.etapas.filter((e) => e.evento_id === eventoId).sort((a, b) => a.numero - b.numero);
  if (numero === 1) return true;
  if (numero === 8) {
    return etapas.find((e) => e.numero === 6)?.estado === "completado";
  }
  const prev = etapas.find((e) => e.numero === numero - 1);
  return prev?.estado === "completado";
}

export function completarEtapa(
  data: AppData,
  etapaId: number,
  opts?: { dato_extra?: string; eventoPatch?: Partial<Evento>; rol?: RolUsuario }
): AppData {
  const etapa = data.etapas.find((e) => e.id === etapaId);
  if (!etapa) return data;

  const err = validarEtapa(data, etapa.evento_id, etapa.numero);
  if (err) throw new Error(err);

  if (!puedeCompletarEtapa(data, etapa.evento_id, etapa.numero)) {
    throw new Error("Completa la etapa anterior primero.");
  }

  let next = data;
  let eventoPatch = opts?.eventoPatch ?? {};

  if (etapa.numero === 7 && next.eventos.find((e) => e.id === etapa.evento_id)?.tipo_conteo === "paquete") {
    const ev = next.eventos.find((e) => e.id === etapa.evento_id)!;
    const nueva = Math.min((ev.cantidad_ejecutada ?? 0) + 1, ev.cantidad_planeada ?? 1);
    eventoPatch = { ...eventoPatch, cantidad_ejecutada: nueva };
  }

  if (Object.keys(eventoPatch).length) {
    next = updateEvento(next, etapa.evento_id, eventoPatch);
  }

  const etapas = next.etapas.map((e) =>
    e.id === etapaId
      ? {
          ...e,
          estado: "completado" as const,
          fecha_completado: new Date().toISOString(),
          ...(opts?.dato_extra !== undefined ? { dato_extra: opts.dato_extra } : {}),
        }
      : e
  );

  const nums = etapas.filter((e) => e.evento_id === etapa.evento_id && e.estado === "completado").length;
  let estado = next.eventos.find((e) => e.id === etapa.evento_id)?.estado ?? "borrador";
  if (nums >= 2) estado = "solicitado";
  if (nums >= 4) estado = "en_cotizacion";
  if (nums >= 6) estado = "aprobado";
  if (nums >= 7) estado = "en_ejecucion";
  if (nums >= 9) estado = "ejecutado";
  if (nums >= 10) estado = "pagado";

  next = updateEvento({ ...next, etapas }, etapa.evento_id, { estado: estado as Evento["estado"] });

  const ev = next.eventos.find((e) => e.id === etapa.evento_id);
  return registrarAuditoria(next, {
    accion: "completar_etapa",
    detalle: `Paso ${etapa.numero}: ${etapa.nombre}${opts?.dato_extra ? ` — ${opts.dato_extra}` : ""}`,
    evento_id: etapa.evento_id,
    rol: opts?.rol,
  });
}

export function proximaEtapa(data: AppData, eventoId: number): Etapa | undefined {
  return data.etapas
    .filter((e) => e.evento_id === eventoId)
    .sort((a, b) => a.numero - b.numero)
    .find((e) => e.estado === "pendiente");
}

export function etapasCompletadas(data: AppData, eventoId: number) {
  return data.etapas.filter((e) => e.evento_id === eventoId && e.estado === "completado").length;
}
