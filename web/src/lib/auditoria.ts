import type { AppData, AuditoriaEntry, RolUsuario } from "./types";

export function registrarAuditoria(
  data: AppData,
  entry: Omit<AuditoriaEntry, "id" | "ts"> & { ts?: string }
): AppData {
  const row: AuditoriaEntry = {
    id: data.nextAuditoriaId ?? 1,
    ts: entry.ts ?? new Date().toISOString(),
    accion: entry.accion,
    detalle: entry.detalle,
    evento_id: entry.evento_id,
    rol: entry.rol,
  };
  return {
    ...data,
    auditoria: [row, ...(data.auditoria ?? [])].slice(0, 500),
    nextAuditoriaId: row.id + 1,
  };
}

export function auditoriaEvento(data: AppData, eventoId: number): AuditoriaEntry[] {
  return (data.auditoria ?? []).filter((a) => a.evento_id === eventoId);
}

export function auditoriaGlobal(data: AppData, limit = 30): AuditoriaEntry[] {
  return (data.auditoria ?? []).slice(0, limit);
}
