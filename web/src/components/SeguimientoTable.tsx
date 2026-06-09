"use client";

import Link from "next/link";
import type { FilaSeguimiento } from "@/lib/alertas";
import { formatoPeso } from "@/lib/calculos";
import { EventoEtiquetas } from "@/components/EventoEtiquetas";
import { ESTADO_LABEL } from "@/lib/constants";

export function SeguimientoTable({ filas, limit }: { filas: FilaSeguimiento[]; limit?: number }) {
  const rows = limit ? filas.slice(0, limit) : filas;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500 border-b text-xs">
            <th className="pb-2 pr-3">Evento</th>
            <th className="pb-2 pr-3">Estimado</th>
            <th className="pb-2 pr-3">Comprometido</th>
            <th className="pb-2 pr-3">Desv.</th>
            <th className="pb-2 pr-3">Exp.</th>
            <th className="pb-2 pr-3">Pasos</th>
            <th className="pb-2 pr-3">Etiquetas</th>
            <th className="pb-2 pr-3">Próxima acción</th>
            <th className="pb-2">Días</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.evento.id} className="border-b border-slate-50 hover:bg-slate-50/80">
              <td className="py-2.5 pr-3 min-w-[200px]">
                <Link href={`/eventos/${f.evento.id}`} className="font-medium text-arm-blue hover:underline block truncate max-w-xs">
                  {f.evento.codigo}
                </Link>
                <span className="text-xs text-slate-500 truncate block max-w-xs">{f.evento.nombre}</span>
                <span className="text-[10px] text-slate-400">{ESTADO_LABEL[f.evento.estado]}</span>
              </td>
              <td className="py-2.5 pr-3 whitespace-nowrap">{formatoPeso(f.estimado)}</td>
              <td className="py-2.5 pr-3 whitespace-nowrap">{formatoPeso(f.comprometido)}</td>
              <td className="py-2.5 pr-3">
                {f.estimado > 0 ? (
                  <span className={f.desviacionPct > 10 ? "text-red-600 font-medium" : "text-slate-600"}>
                    {f.desviacionPct > 0 ? "+" : ""}
                    {f.desviacionPct}%
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="py-2.5 pr-3">{f.expedientePct}%</td>
              <td className="py-2.5 pr-3">{f.pasosDone}/10</td>
              <td className="py-2.5 pr-3 max-w-[180px]">
                <EventoEtiquetas etiquetas={f.etiquetas} compact />
              </td>
              <td className="py-2.5 pr-3 text-xs text-slate-600 max-w-[140px] truncate" title={f.proximaAccion}>
                {f.proximaAccion}
              </td>
              <td className="py-2.5 whitespace-nowrap">
                {f.diasAlEvento === null ? (
                  "—"
                ) : (
                  <span className={f.diasAlEvento <= 7 && f.diasAlEvento >= 0 ? "text-red-600 font-medium" : ""}>
                    {f.diasAlEvento}d
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
