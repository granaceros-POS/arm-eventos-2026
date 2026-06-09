"use client";

import type { PresupuestoTriple } from "@/lib/types";
import { formatoPeso } from "@/lib/calculos";

export function PresupuestoTripleBar({ triple, compact }: { triple: PresupuestoTriple; compact?: boolean }) {
  const semCls =
    triple.semaforo === "rojo"
      ? "text-red-700 bg-red-50 border-red-200"
      : triple.semaforo === "amarillo"
        ? "text-amber-800 bg-amber-50 border-amber-200"
        : "text-emerald-800 bg-emerald-50 border-emerald-200";

  if (compact) {
    return (
      <div className="flex flex-wrap gap-3 text-xs">
        <span>Est. {formatoPeso(triple.estimado)}</span>
        <span>Comp. {formatoPeso(triple.comprometido)}</span>
        <span>Ejec. {formatoPeso(triple.ejecutado)}</span>
        {triple.estimado > 0 && (
          <span className={`px-1.5 py-0.5 rounded border ${semCls}`}>
            {triple.desviacionPct > 0 ? "+" : ""}
            {triple.desviacionPct}%
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3 text-sm">
      <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
        <p className="text-xs text-slate-500">Estimado (matriz)</p>
        <p className="font-semibold text-arm-dark">{formatoPeso(triple.estimado)}</p>
      </div>
      <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
        <p className="text-xs text-blue-600">Comprometido (costeo)</p>
        <p className="font-semibold text-arm-blue">{formatoPeso(triple.comprometido)}</p>
      </div>
      <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
        <p className="text-xs text-emerald-700">Ejecutado / pagado</p>
        <p className="font-semibold text-emerald-800">{formatoPeso(triple.ejecutado)}</p>
      </div>
      {triple.estimado > 0 && (
        <p className={`col-span-3 text-xs px-2 py-1 rounded border ${semCls}`}>
          Desviación estimado → comprometido: {triple.desviacionPct > 0 ? "+" : ""}
          {triple.desviacionPct}%
        </p>
      )}
    </div>
  );
}
