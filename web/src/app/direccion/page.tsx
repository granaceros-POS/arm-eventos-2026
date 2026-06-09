"use client";

import Link from "next/link";
import { useAppData } from "@/hooks/useAppData";
import {
  semaforoContrato,
  presupuestoPorLinea,
  calendario60Dias,
  formatoPeso,
} from "@/lib/metrics";
import { cumplimientoExpediente, cumplimientoPromedio } from "@/lib/expediente";
import { resumenContratoTriple } from "@/lib/presupuesto";
import { EjecucionBoard } from "@/components/EjecucionBoard";

function SemaforoBadge({ s }: { s: "verde" | "amarillo" | "rojo" }) {
  const cls =
    s === "verde"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : s === "amarillo"
        ? "bg-amber-100 text-amber-800 border-amber-200"
        : "bg-red-100 text-red-800 border-red-200";
  const label = s === "verde" ? "En control" : s === "amarillo" ? "Atención" : "Crítico";
  return <span className={`text-xs px-2 py-1 rounded-full border font-medium ${cls}`}>{label}</span>;
}

export default function DireccionPage() {
  const { data } = useAppData();
  const contrato = semaforoContrato(data);
  const triple = resumenContratoTriple(data);
  const calendario = calendario60Dias(data);
  const docPct = cumplimientoPromedio(data);

  return (
    <div className="p-6 lg:p-8 max-w-[1400px]">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-arm-blue uppercase tracking-wide">Vista dirección</p>
          <h1 className="text-2xl font-bold text-arm-dark mt-1">Tablero ejecutivo ARM 2026</h1>
          <p className="text-slate-500 mt-1">Presupuesto en 3 capas · plan de ejecución</p>
        </div>
        <SemaforoBadge s={contrato.semaforo} />
      </header>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
        <h2 className="font-semibold text-arm-dark mb-4">Presupuesto del contrato — tres capas</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-4">
          <div className="bg-slate-50 rounded-lg p-3 border">
            <p className="text-xs text-slate-500">Licitación total</p>
            <p className="font-bold text-lg">{formatoPeso(triple.licitacion)}</p>
          </div>
          <div className="bg-slate-50 rounded-lg p-3 border">
            <p className="text-xs text-slate-500">Estimado matriz (34 ev.)</p>
            <p className="font-bold text-lg">{formatoPeso(triple.estimadoMatriz)}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-blue-600">Comprometido (costeo)</p>
            <p className="font-bold text-lg text-arm-blue">{formatoPeso(triple.comprometido)}</p>
          </div>
          <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
            <p className="text-xs text-emerald-700">Ejecutado / pagado</p>
            <p className="font-bold text-lg">{formatoPeso(triple.ejecutado)}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Brecha matriz → licitación (funcionamiento + bolsa): {formatoPeso(triple.brechaMatriz)} · Disponible:{" "}
          {formatoPeso(triple.disponible)}
        </p>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden mt-3">
          <div
            className={`h-full rounded-full ${contrato.semaforo === "rojo" ? "bg-red-500" : contrato.semaforo === "amarillo" ? "bg-amber-500" : "bg-emerald-500"}`}
            style={{ width: `${Math.min(contrato.pct, 100)}%` }}
          />
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
        <h2 className="font-semibold text-arm-dark mb-1">Plan de ejecución estratégico</h2>
        <p className="text-xs text-slate-500 mb-4">Vista agregada por línea — plan vs real comprometido</p>
        <EjecucionBoard data={data} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-arm-dark mb-1">Cumplimiento documental</h2>
          <p className="text-4xl font-bold text-arm-blue">{docPct}%</p>
          <p className="text-sm text-slate-600 mt-2">
            {data.eventos.filter((e) => cumplimientoExpediente(data, e) === 100).length} eventos con expediente completo
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-arm-dark mb-4">Calendario 60 días</h2>
          <ul className="space-y-2 max-h-48 overflow-y-auto">
            {calendario.slice(0, 8).map(({ evento, diasRestantes, cumplimiento }) => (
              <li key={evento.id} className="flex justify-between text-sm py-1 border-b border-slate-50">
                <Link href={`/eventos/${evento.id}`} className="text-arm-blue hover:underline truncate max-w-[70%]">
                  {evento.nombre.slice(0, 40)}…
                </Link>
                <span className="text-xs text-slate-500">{diasRestantes}d · doc {cumplimiento}%</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-semibold text-arm-dark mb-4">Presupuesto por línea</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b text-xs">
                <th className="pb-2 pr-4">Línea</th>
                <th className="pb-2 pr-4">Asignado</th>
                <th className="pb-2 pr-4">Comprometido</th>
                <th className="pb-2 pr-4">Ejecutado</th>
                <th className="pb-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.lineas.map((ln) => {
                const p = presupuestoPorLinea(data, ln);
                return (
                  <tr key={ln.id} className="border-b border-slate-50">
                    <td className="py-3 pr-4 font-medium">{ln.icono} {ln.nombre}</td>
                    <td className="py-3 pr-4">{formatoPeso(ln.presupuesto_asignado)}</td>
                    <td className="py-3 pr-4">{formatoPeso(p.comprometido)}</td>
                    <td className="py-3 pr-4">{formatoPeso(p.ejecutado)}</td>
                    <td className="py-3"><SemaforoBadge s={p.semaforo} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-6 text-sm">
        <Link href="/seguimiento" className="text-arm-blue hover:underline">
          Ver tabla de seguimiento completa →
        </Link>
      </p>
    </div>
  );
}
