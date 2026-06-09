"use client";

import { useState } from "react";
import { useAppData } from "@/hooks/useAppData";
import { EventCard } from "@/components/EventCard";
import { calcularCostoEvento, subtotalItems } from "@/lib/calculos";
import { etapasCompletadas, proximaEtapa } from "@/lib/store";
import { etiquetasEvento } from "@/lib/alertas";

export default function EventosPage() {
  const { data } = useAppData();
  const [filtroLinea, setFiltroLinea] = useState<number | "">("");
  const [buscar, setBuscar] = useState("");

  const { eventos, lineas, items, parametros } = data;
  const lineaMap = Object.fromEntries(lineas.map((l) => [l.id, l]));

  const filtrados = eventos.filter((ev) => {
    if (filtroLinea && ev.linea_id !== filtroLinea) return false;
    if (buscar && !ev.nombre.toLowerCase().includes(buscar.toLowerCase()) && !ev.codigo.toLowerCase().includes(buscar.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Todos los eventos</h1>
        <p className="text-slate-500 mt-1">{eventos.length} eventos en la matriz 2026</p>
      </header>

      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="search"
          placeholder="Buscar por nombre o código…"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-2 border border-slate-200 rounded-lg text-sm"
        />
        <select
          value={filtroLinea}
          onChange={(e) => setFiltroLinea(e.target.value ? Number(e.target.value) : "")}
          className="px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white"
        >
          <option value="">Todas las líneas</option>
          {lineas.map((l) => (
            <option key={l.id} value={l.id}>{l.icono} {l.nombre}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtrados.map((ev) => {
          const evItems = items.filter((i) => i.evento_id === ev.id);
          const costo = calcularCostoEvento(subtotalItems(evItems), parametros.pct_intermediacion, parametros.pct_iva).total;
          const next = proximaEtapa(data, ev.id);
          return (
            <EventCard
              key={ev.id}
              evento={ev}
              linea={lineaMap[ev.linea_id]}
              costoTotal={costo}
              etapasDone={etapasCompletadas(data, ev.id)}
              proximaAccion={next?.nombre}
              etiquetas={etiquetasEvento(data, ev)}
            />
          );
        })}
      </div>
    </div>
  );
}
