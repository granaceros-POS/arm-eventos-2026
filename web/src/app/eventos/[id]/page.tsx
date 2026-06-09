"use client";

import { use } from "react";
import Link from "next/link";
import { useState } from "react";
import { useAppData } from "@/hooks/useAppData";
import { StageFlow } from "@/components/StageFlow";
import { ExpedientePanel } from "@/components/ExpedientePanel";
import { PresupuestoTripleBar } from "@/components/PresupuestoTripleBar";
import { AuditoriaTimeline } from "@/components/AuditoriaTimeline";
import { formatoPeso } from "@/lib/calculos";
import { etapasCompletadas } from "@/lib/store";
import { cumplimientoExpediente } from "@/lib/expediente";
import { auditoriaEvento } from "@/lib/auditoria";
import { presupuestoTriple } from "@/lib/presupuesto";
import { EventoEtiquetas } from "@/components/EventoEtiquetas";
import { etiquetasEvento } from "@/lib/alertas";
import { ESTADO_LABEL, ESTADO_COLOR } from "@/lib/constants";

export default function EventoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const eventoId = Number(id);
  const { data, persist } = useAppData();
  const [tab, setTab] = useState<"paso" | "expediente" | "auditoria">("paso");

  const evento = data.eventos.find((e) => e.id === eventoId);
  const linea = data.lineas.find((l) => l.id === evento?.linea_id);
  const items = data.items.filter((i) => i.evento_id === eventoId);
  const etapas = data.etapas.filter((e) => e.evento_id === eventoId);

  if (!evento) {
    return (
      <div className="p-8">
        <p>Evento no encontrado.</p>
        <Link href="/eventos" className="text-arm-blue">← Volver</Link>
      </div>
    );
  }

  const triple = presupuestoTriple(data, evento);
  const estadoClass = ESTADO_COLOR[evento.estado] ?? ESTADO_COLOR.borrador;
  const done = etapasCompletadas(data, eventoId);
  const expPct = cumplimientoExpediente(data, evento);
  const audit = auditoriaEvento(data, eventoId);
  const tags = etiquetasEvento(data, evento);

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      <Link href="/" className="text-sm text-slate-500 hover:text-arm-blue mb-4 inline-block">
        ← Tablero
      </Link>

      <header className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-slate-400 mb-1">{evento.codigo}</p>
            <h1 className="text-xl font-bold text-arm-dark">{evento.nombre}</h1>
            {linea && <p className="text-sm text-slate-500 mt-1">{linea.icono} {linea.nombre}</p>}
            {evento.responsable_arm && (
              <p className="text-xs text-slate-500 mt-1">Responsable: {evento.responsable_arm}</p>
            )}
            {evento.tipo_conteo === "paquete" && (
              <p className="text-xs text-slate-500 mt-1">
                Paquete: {evento.cantidad_ejecutada ?? 0}/{evento.cantidad_planeada ?? 1} ejecutados
              </p>
            )}
            {evento.tipo_gasto && (
              <span className="inline-block mt-2 text-[10px] uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {evento.tipo_gasto}
              </span>
            )}
          </div>
          <span className={`text-sm px-3 py-1 rounded-full border font-medium ${estadoClass}`}>
            {ESTADO_LABEL[evento.estado]}
          </span>
        </div>
        <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-arm-blue rounded-full" style={{ width: `${(done / 10) * 100}%` }} />
        </div>
        <p className="text-xs text-slate-500 mt-1">
          {done}/10 pasos · Expediente {expPct}% · Estimado {formatoPeso(triple.estimado)}
        </p>
        {tags.length > 0 && (
          <div className="mt-3">
            <EventoEtiquetas etiquetas={tags} />
          </div>
        )}
        <div className="mt-4">
          <PresupuestoTripleBar triple={triple} />
        </div>
      </header>

      <div className="flex gap-2 mb-6 flex-wrap">
        {(["paso", "expediente", "auditoria"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === t ? "bg-arm-blue text-white" : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {t === "paso" ? "Paso actual" : t === "expediente" ? `Expediente (${expPct}%)` : `Auditoría (${audit.length})`}
          </button>
        ))}
      </div>

      {tab === "paso" ? (
        <>
          <p className="text-sm text-slate-600 mb-4">
            Un paso a la vez. PIN <strong>2026</strong> para editar (coordinación / responsable). PDFs reales con el generador ARM.
          </p>
          <StageFlow data={data} evento={evento} etapas={etapas} items={items} onPersist={persist} wizard />
        </>
      ) : tab === "expediente" ? (
        <ExpedientePanel data={data} evento={evento} items={items} />
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <AuditoriaTimeline entries={audit} />
        </section>
      )}
    </div>
  );
}
