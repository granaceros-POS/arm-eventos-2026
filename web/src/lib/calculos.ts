import type { Item } from "./types";

export function calcularCostoEvento(
  subtotalItems: number,
  pctIntermediacion: number,
  pctIva: number
) {
  const intermediacion = subtotalItems * (pctIntermediacion / 100);
  const baseIva = subtotalItems + intermediacion;
  const iva = baseIva * (pctIva / 100);
  const total = baseIva + iva;
  return {
    subtotal_items: Math.round(subtotalItems),
    intermediacion: Math.round(intermediacion),
    base_iva: Math.round(baseIva),
    iva: Math.round(iva),
    total: Math.round(total),
  };
}

export function subtotalItems(items: Item[]) {
  return items.reduce(
    (acc, it) => acc + (it.cantidad || 0) * (it.costo_unitario || 0),
    0
  );
}

export function formatoPeso(valor: number) {
  return `$${Math.round(valor).toLocaleString("es-CO").replace(/,/g, ".")}`;
}

export function pctPresupuesto(total: number, presupuesto: number) {
  if (!presupuesto) return 0;
  return Math.round((total / presupuesto) * 1000) / 10;
}
