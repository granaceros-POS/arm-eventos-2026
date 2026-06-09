import { createClient } from "@supabase/supabase-js";
import type { AppData, Cotizacion, Evento, Item } from "./types";
import { normalizeDataFromApi } from "./store";

export function supabaseConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function parseJsonArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw as string[];
  if (typeof raw === "string") {
    try {
      const p = JSON.parse(raw);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function loadFromSupabase(): Promise<AppData | null> {
  if (!supabaseConfigured()) return null;

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [
    { data: parametros, error: e0 },
    { data: lineas, error: e1 },
    { data: eventosRaw, error: e2 },
    { data: itemsRaw, error: e3 },
    { data: etapas, error: e4 },
    { data: cotsRaw, error: e5 },
    { data: auditRaw, error: e6 },
  ] = await Promise.all([
    sb.from("parametros").select("*").limit(1).single(),
    sb.from("lineas").select("*").order("orden"),
    sb.from("eventos").select("*").order("id"),
    sb.from("items").select("*").order("evento_id").order("orden", { ascending: true }),
    sb.from("etapas").select("*").order("evento_id").order("numero", { ascending: true }),
    sb.from("cotizaciones").select("*").order("evento_id").order("numero", { ascending: true }),
    sb.from("auditoria").select("*").order("id", { ascending: false }).limit(500),
  ]);

  if (e0 || e1 || e2 || e4) return null;
  if (!lineas?.length || !eventosRaw?.length) return null;

  const eventos: Evento[] = eventosRaw.map((ev) => ({
    id: ev.id,
    codigo: ev.codigo ?? "",
    nombre: ev.nombre ?? "",
    linea_id: ev.linea_id,
    area: ev.area,
    dependencia_solicitante: ev.dependencia_solicitante,
    responsable_arm: ev.responsable_arm,
    fecha_evento: ev.fecha_evento,
    municipio: ev.municipio,
    descripcion: ev.descripcion,
    objetivo: ev.objetivo,
    presupuesto_estimado: Number(ev.presupuesto_estimado ?? 0),
    estado: ev.estado ?? "borrador",
    prioridad: ev.prioridad ?? "media",
    aforo_estimado: ev.aforo_estimado,
    tipo_actividad: ev.tipo_actividad,
    numero_radicado: ev.numero_radicado,
    fecha_radicado: ev.fecha_radicado,
    valor_pagado: ev.valor_pagado,
    fecha_pago: ev.fecha_pago,
    referencia_pago: ev.referencia_pago,
    servicios_requeridos: parseJsonArray(ev.servicios_requeridos),
  }));

  const items: Item[] = (itemsRaw ?? []).map((it) => ({
    id: it.id,
    evento_id: it.evento_id,
    categoria: it.categoria ?? "logistica",
    nombre: it.nombre ?? "",
    cantidad: it.cantidad ?? 1,
    costo_unitario: Number(it.costo_unitario ?? 0),
    especificaciones: it.especificaciones,
    proveedor: it.proveedor ?? "Operador",
    disponible: !!it.disponible,
  }));

  const cotizaciones: Cotizacion[] = (cotsRaw ?? []).map((c) => {
    let itemsCot: Cotizacion["items"] = [];
    const raw = c.items_json;
    if (Array.isArray(raw)) itemsCot = raw;
    else if (typeof raw === "string") {
      try {
        itemsCot = JSON.parse(raw);
      } catch {
        itemsCot = [];
      }
    }
    return {
      id: c.id,
      evento_id: c.evento_id,
      numero: c.numero ?? 1,
      proveedor_nombre: c.proveedor_nombre ?? "",
      nit: c.nit,
      total: Number(c.total ?? 0),
      items: itemsCot,
      recibida: !!(c.recibida ?? c.proveedor_nombre),
      recomendado: !!c.recomendado,
      justificacion: c.justificacion,
    };
  });

  const auditoria = (auditRaw ?? []).map((a) => ({
    id: a.id,
    evento_id: a.evento_id,
    accion: a.accion ?? "",
    detalle: a.detalle ?? "",
    ts: a.created_at ?? new Date().toISOString(),
  }));

  const maxEv = Math.max(...eventos.map((e) => e.id), 0);
  const maxIt = Math.max(...items.map((i) => i.id), 0);
  const maxEt = Math.max(...(etapas ?? []).map((e) => e.id), 0);
  const maxCo = Math.max(...cotizaciones.map((c) => c.id), 0);
  const maxAu = Math.max(...auditoria.map((a) => a.id), 0);

  const p = parametros ?? {};
  const raw: AppData = {
    parametros: {
      presupuesto_total: Number(p.presupuesto_total ?? 1361000000),
      pct_intermediacion: Number(p.pct_intermediacion ?? 10),
      pct_iva: Number(p.pct_iva ?? 19),
      edit_pin: String(p.edit_pin ?? "2026"),
    },
    lineas: (lineas ?? []).map((l) => ({
      id: l.id,
      nombre: l.nombre,
      presupuesto_asignado: Number(l.presupuesto_asignado ?? 0),
      color_hex: l.color_hex ?? "#374151",
      icono: l.icono ?? "📋",
      orden: l.orden ?? 0,
    })),
    eventos,
    items,
    cotizaciones,
    etapas: (etapas ?? []).map((e) => ({
      id: e.id,
      evento_id: e.evento_id,
      numero: e.numero,
      nombre: e.nombre,
      estado: e.estado === "completado" ? "completado" : "pendiente",
      fecha_completado: e.fecha_completado,
      dato_extra: e.dato_extra,
    })),
    auditoria,
    nextEventoId: maxEv + 1,
    nextItemId: maxIt + 1,
    nextEtapaId: maxEt + 1,
    nextCotizacionId: maxCo + 1,
    nextAuditoriaId: maxAu + 1,
  };

  if (e3 || e5 || e6) {
    /* tablas opcionales vacías */
  }

  return normalizeDataFromApi(raw);
}
