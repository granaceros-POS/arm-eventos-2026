"use client";

import Link from "next/link";
import { useAppData } from "@/hooks/useAppData";
import { BudgetBar } from "@/components/BudgetBar";
import { PipelineBoard } from "@/components/PipelineBoard";
import { proximaEtapa } from "@/lib/store";
import { EventCard } from "@/components/EventCard";
import { resumenContratoTriple } from "@/lib/presupuesto";
import { presupuestoTriple } from "@/lib/presupuesto";
import { etiquetasEvento } from "@/lib/alertas";
import { formatoPeso } from "@/lib/calculos";

export default function HomePage() {
  const { data } = useAppData();
  const { eventos, lineas } = data;
  const lineaMap = Object.fromEntries(lineas.map((l) => [l.id, l]));
  const triple = resumenContratoTriple(data);

  const accion = eventos
    .map((ev) => {
      const next = proximaEtapa(data, ev.id);
      if (!next) return null;
      const done = data.etapas.filter((e) => e.evento_id === ev.id && e.estado === "completado").length;
      if (done >= 10) return null;
      return { ev, next, done };
    })
    .filter(Boolean) as { ev: typeof eventos[0]; next: { nombre: string }; done: number }[];

  return (
    <div className="p-6 lg:p-8 max-w-[1600px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-arm-dark">Centro de operación</h1>
          <p className="text-slate-500 mt-1">
            {eventos.length} eventos · Contrato operador logístico 2026
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/seguimiento"
            className="text-sm px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium"
          >
            Seguimiento →
          </Link>
          <Link
            href="/direccion"
            className="text-sm px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-arm-blue font-medium"
          >
            Vista dirección →
          </Link>
        </div>
      </header>

      <div className="mb-4">
        <BudgetBar presupuestoTotal={triple.licitacion} comprometido={triple.comprometido} />
      </div>
      <p className="text-xs text-slate-500 mb-8">
        Estimado matriz {formatoPeso(triple.estimadoMatriz)} · Ejecutado {formatoPeso(triple.ejecutado)} · Disponible{" "}
        {formatoPeso(triple.disponible)}
      </p>

      {accion.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
            Requiere acción ({accion.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accion.slice(0, 6).map(({ ev, next, done }) => {
              const t = presupuestoTriple(data, ev);
              return (
                <EventCard
                  key={ev.id}
                  evento={ev}
                  linea={lineaMap[ev.linea_id]}
                  costoTotal={t.comprometido}
                  etapasDone={done}
                  proximaAccion={next.nombre}
                  etiquetas={etiquetasEvento(data, ev)}
                />
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
          Pipeline de eventos
        </h2>
        <PipelineBoard data={data} />
      </section>
    </div>
  );
}
