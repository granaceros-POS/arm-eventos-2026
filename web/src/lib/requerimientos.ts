import type { Item } from "./types";
import { PLANTILLAS_ITEMS } from "./seed-events";

export type RequerimientoDef = {
  id: string;
  label: string;
  categoria: string;
  plantillaKey?: keyof typeof PLANTILLAS_ITEMS;
};

export const REQUERIMIENTOS_ESTANDAR: RequerimientoDef[] = [
  { id: "espacio", label: "Espacio y mobiliario", categoria: "espacios", plantillaKey: "evento_masivo" },
  { id: "audiovisual", label: "Equipamiento audiovisual", categoria: "audiovisual" },
  { id: "catering", label: "Catering / alimentación", categoria: "alimentacion", plantillaKey: "mesa_tecnica" },
  { id: "registro", label: "Registro y acreditación", categoria: "logistica" },
  { id: "complementarios", label: "Servicios complementarios", categoria: "logistica" },
  { id: "material_pop", label: "Material POP / pendones", categoria: "material_pop" },
  { id: "sonido", label: "Sonido / micrófonos", categoria: "logistica", plantillaKey: "rueda_prensa" },
];

export const REQUERIMIENTOS_POR_ACTIVIDAD: Record<string, string[]> = {
  evento_masivo: ["espacio", "audiovisual", "catering", "registro", "complementarios"],
  mesa_tecnica: ["catering", "espacio", "audiovisual"],
  rueda_prensa: ["sonido", "material_pop", "catering"],
  jornada_territorial: ["material_pop", "catering", "complementarios"],
  interno: ["catering"],
  material_pop: ["material_pop"],
  default: ["catering", "espacio"],
};

export function requerimientosSugeridos(tipoActividad?: string, servicios?: string[]): string[] {
  if (servicios?.length) return servicios;
  const key = tipoActividad && REQUERIMIENTOS_POR_ACTIVIDAD[tipoActividad] ? tipoActividad : "default";
  return REQUERIMIENTOS_POR_ACTIVIDAD[key];
}

export function itemsDesdeRequerimientos(
  eventoId: number,
  reqIds: string[],
  tipoActividad?: string
): Omit<Item, "id" | "evento_id">[] {
  const items: Omit<Item, "id" | "evento_id">[] = [];
  const usedPlantilla = new Set<string>();

  reqIds.forEach((rid) => {
    const def = REQUERIMIENTOS_ESTANDAR.find((r) => r.id === rid);
    if (!def) return;

    if (def.plantillaKey && !usedPlantilla.has(def.plantillaKey)) {
      usedPlantilla.add(def.plantillaKey);
      const tpl = PLANTILLAS_ITEMS[def.plantillaKey];
      if (tpl) {
        tpl.forEach((t) => {
          items.push({ ...t, disponible: false });
        });
        return;
      }
    }

    items.push({
      categoria: def.categoria,
      nombre: def.label,
      cantidad: 1,
      costo_unitario: 0,
      especificaciones: "Según matriz ARM / operador",
      proveedor: "Operador",
      disponible: false,
    });
  });

  if (items.length === 0 && tipoActividad && PLANTILLAS_ITEMS[tipoActividad as keyof typeof PLANTILLAS_ITEMS]) {
    PLANTILLAS_ITEMS[tipoActividad as keyof typeof PLANTILLAS_ITEMS].forEach((t) => {
      items.push({ ...t, disponible: false });
    });
  }

  return items;
}

export function labelRequerimiento(id: string): string {
  return REQUERIMIENTOS_ESTANDAR.find((r) => r.id === id)?.label ?? id;
}
