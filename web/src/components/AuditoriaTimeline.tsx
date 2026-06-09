"use client";

import type { AuditoriaEntry } from "@/lib/types";
import { etiquetaRol } from "@/lib/roles";

export function AuditoriaTimeline({ entries }: { entries: AuditoriaEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">Sin movimientos registrados aún.</p>;
  }

  return (
    <ol className="space-y-3 border-l-2 border-slate-200 ml-2 pl-4">
      {entries.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-arm-blue border-2 border-white" />
          <p className="text-sm font-medium text-arm-dark">{e.accion.replace(/_/g, " ")}</p>
          <p className="text-xs text-slate-600">{e.detalle}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {new Date(e.ts).toLocaleString("es-CO")}
            {e.rol ? ` · ${etiquetaRol(e.rol)}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}
