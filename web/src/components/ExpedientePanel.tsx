"use client";

import type { AppData, Evento, Item } from "@/lib/types";
import {
  DOCUMENTOS_EXPEDIENTE,
  ETAPA_PDF,
  estadoDocumento,
  cumplimientoExpediente,
} from "@/lib/expediente";
import { descargarPdfArm } from "@/lib/pdf-client";

type Props = {
  data: AppData;
  evento: Evento;
  items: Item[];
};

export function ExpedientePanel({ data, evento, items }: Props) {
  const pct = cumplimientoExpediente(data, evento);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-arm-dark">Expediente documental</h2>
          <p className="text-xs text-slate-500 mt-0.5">8 requisitos · radicado, 6 formatos ARM y pago</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-arm-blue">{pct}%</p>
          <p className="text-xs text-slate-500">cumplimiento</p>
        </div>
      </div>

      <ul className="divide-y divide-slate-100">
        {DOCUMENTOS_EXPEDIENTE.map((doc) => {
          const estado = estadoDocumento(data, evento, doc);
          const icon = estado === "ok" ? "✓" : estado === "pendiente" ? "○" : "—";
          const color =
            estado === "ok"
              ? "text-emerald-700 bg-emerald-50"
              : estado === "pendiente"
                ? "text-amber-700 bg-amber-50"
                : "text-slate-400 bg-slate-50";

          return (
            <li key={doc.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${color}`}>
                  {icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-arm-dark truncate">{doc.label}</p>
                  {doc.id === "radicado" && evento.numero_radicado && (
                    <p className="text-xs text-slate-500">{evento.numero_radicado} · {evento.fecha_radicado}</p>
                  )}
                  {doc.id === "pago" && evento.referencia_pago && (
                    <p className="text-xs text-slate-500">{evento.referencia_pago} · {evento.fecha_pago}</p>
                  )}
                </div>
              </div>
              {doc.tipo === "pdf" && doc.etapa && ETAPA_PDF[doc.etapa] && estado === "ok" && (
                <button
                  type="button"
                  className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
                  onClick={() =>
                    descargarPdfArm({
                      etapa: doc.etapa!,
                      data,
                      evento,
                      items,
                    })
                  }
                >
                  📄 Descargar
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
