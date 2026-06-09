"use client";

import Link from "next/link";
import { useAppData } from "@/hooks/useAppData";
import { useResponsable, RESPONSABLES_SUGERIDOS } from "@/hooks/useResponsable";
import { misPendientes } from "@/lib/metrics";
import { EventCard } from "@/components/EventCard";
import { etiquetasEvento } from "@/lib/alertas";
import { calcularCostoEvento, subtotalItems } from "@/lib/calculos";

export default function MiBandejaPage() {
  const { data } = useAppData();
  const { responsable, setResponsable } = useResponsable();
  const pendientes = misPendientes(data, responsable);
  const lineaMap = Object.fromEntries(data.lineas.map((l) => [l.id, l]));

  return (
    <div className="p-6 lg:p-8 max-w-[1200px]">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-arm-dark">Mi bandeja</h1>
        <p className="text-slate-500 mt-1">Pendientes filtrados por responsable ARM</p>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-600">
          Responsable:
          <select
            className="ml-2 px-3 py-2 border border-slate-200 rounded-lg text-sm"
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
          >
            {RESPONSABLES_SUGERIDOS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
        <span className="text-sm text-slate-500">{pendientes.length} pendiente(s)</span>
      </div>

      {pendientes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          No hay pasos pendientes para este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pendientes.map(({ ev, next, done }) => {
            const evItems = data.items.filter((i) => i.evento_id === ev.id);
            const costo = calcularCostoEvento(
              subtotalItems(evItems),
              data.parametros.pct_intermediacion,
              data.parametros.pct_iva
            ).total;
            return (
              <EventCard
                key={ev.id}
                evento={ev}
                linea={lineaMap[ev.linea_id]}
                costoTotal={costo}
                etapasDone={done}
                proximaAccion={`Paso ${next.numero}: ${next.nombre}`}
                etiquetas={etiquetasEvento(data, ev)}
              />
            );
          })}
        </div>
      )}

      <p className="mt-6 text-sm text-slate-500">
        <Link href="/" className="text-arm-blue hover:underline">← Volver al tablero operativo</Link>
      </p>
    </div>
  );
}
