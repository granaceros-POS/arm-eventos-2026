"use client";

import type { Evento, Linea, AppData } from "@/lib/types";
import { PIPELINE_COLUMNS } from "@/lib/constants";
import { EventCard } from "./EventCard";
import { calcularCostoEvento, subtotalItems } from "@/lib/calculos";
import { etapasCompletadas, proximaEtapa } from "@/lib/store";
import { etiquetasEvento } from "@/lib/alertas";

interface Props {
  data: AppData;
}

export function PipelineBoard({ data }: Props) {
  const { eventos, lineas, items, parametros } = data;
  const lineaMap = Object.fromEntries(lineas.map((l) => [l.id, l]));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {PIPELINE_COLUMNS.map((col) => {
        const colEventos = eventos.filter((e) => col.estados.includes(e.estado));
        return (
          <div key={col.key} className="min-w-0">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-sm font-semibold text-slate-700">{col.label}</h2>
              <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                {colEventos.length}
              </span>
            </div>
            <div className="space-y-3">
              {colEventos.map((ev) => {
                const evItems = items.filter((i) => i.evento_id === ev.id);
                const costo = calcularCostoEvento(
                  subtotalItems(evItems),
                  parametros.pct_intermediacion,
                  parametros.pct_iva
                ).total;
                const done = etapasCompletadas(data, ev.id);
                const next = proximaEtapa(data, ev.id);
                return (
                  <EventCard
                    key={ev.id}
                    evento={ev}
                    linea={lineaMap[ev.linea_id]}
                    costoTotal={costo}
                    etapasDone={done}
                    proximaAccion={next ? `Completar: ${next.nombre}` : undefined}
                    etiquetas={etiquetasEvento(data, ev)}
                  />
                );
              })}
              {colEventos.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
                  Sin eventos
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
