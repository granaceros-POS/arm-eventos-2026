import Link from "next/link";
import type { Evento, Linea } from "@/lib/types";
import { ESTADO_COLOR, ESTADO_LABEL } from "@/lib/constants";
import { formatoPeso } from "@/lib/calculos";

import type { EtiquetaEvento } from "@/lib/alertas";
import { EventoEtiquetas } from "./EventoEtiquetas";

interface Props {
  evento: Evento;
  linea?: Linea;
  costoTotal: number;
  etapasDone: number;
  proximaAccion?: string;
  etiquetas?: EtiquetaEvento[];
}

export function EventCard({ evento, linea, costoTotal, etapasDone, proximaAccion, etiquetas }: Props) {
  const estadoClass = ESTADO_COLOR[evento.estado] ?? ESTADO_COLOR.borrador;

  return (
    <Link
      href={`/eventos/${evento.id}`}
      className="block bg-white rounded-xl border border-slate-200 p-4 hover:border-arm-blue hover:shadow-md transition-all group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-xs font-mono text-slate-400">{evento.codigo}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${estadoClass}`}>
          {ESTADO_LABEL[evento.estado] ?? evento.estado}
        </span>
      </div>

      <h3 className="font-semibold text-arm-dark text-sm leading-snug group-hover:text-arm-blue mb-2">
        {evento.nombre}
      </h3>

      {linea && (
        <p className="text-xs text-slate-500 mb-3">
          {linea.icono} {linea.nombre}
        </p>
      )}

      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
        <span>{evento.fecha_evento ?? "Sin fecha"}</span>
        <span className="font-semibold text-arm-dark">{formatoPeso(costoTotal)}</span>
      </div>

      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-arm-blue rounded-full transition-all"
          style={{ width: `${(etapasDone / 10) * 100}%` }}
        />
      </div>
      <p className="text-xs text-slate-400 mt-1">{etapasDone}/10 etapas</p>

      {etiquetas && etiquetas.length > 0 && <EventoEtiquetas etiquetas={etiquetas} />}

      {proximaAccion && (
        <p className="mt-2 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-md border border-amber-100">
          → {proximaAccion}
        </p>
      )}
    </Link>
  );
}
