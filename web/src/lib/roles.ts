import type { Evento, RolUsuario } from "./types";

export const ROLES: { id: RolUsuario; label: string; descripcion: string }[] = [
  { id: "responsable", label: "Responsable ARM", descripcion: "Ve y edita sus eventos (con PIN)" },
  { id: "coordinacion", label: "Coordinación logística", descripcion: "Edición completa con PIN" },
  { id: "direccion", label: "Dirección", descripcion: "Solo lectura — tableros y seguimiento" },
  { id: "operador_externo", label: "Operador (demo)", descripcion: "Solo cotizaciones — pendiente portal real" },
];

export function puedeEditarFlujo(rol: RolUsuario, editMode: boolean): boolean {
  if (rol === "direccion" || rol === "operador_externo") return false;
  return editMode;
}

export function puedeVerEvento(rol: RolUsuario, evento: Evento, responsableFiltro?: string): boolean {
  if (rol === "coordinacion" || rol === "direccion") return true;
  if (rol === "operador_externo") return evento.estado === "en_cotizacion" || evento.estado === "aprobado";
  if (responsableFiltro && responsableFiltro !== "Todos") {
    return (evento.responsable_arm ?? "").toLowerCase().includes(responsableFiltro.toLowerCase());
  }
  return true;
}

export function etiquetaRol(rol: RolUsuario): string {
  return ROLES.find((r) => r.id === rol)?.label ?? rol;
}
