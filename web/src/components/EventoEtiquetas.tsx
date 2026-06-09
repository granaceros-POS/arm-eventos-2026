import type { EtiquetaEvento } from "@/lib/alertas";

const SEV: Record<EtiquetaEvento["severidad"], string> = {
  alta: "bg-red-100 text-red-800 border-red-200",
  media: "bg-amber-100 text-amber-800 border-amber-200",
  baja: "bg-slate-100 text-slate-600 border-slate-200",
};

export function EventoEtiquetas({ etiquetas, compact }: { etiquetas: EtiquetaEvento[]; compact?: boolean }) {
  if (etiquetas.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-1 ${compact ? "" : "mt-2"}`}>
      {etiquetas.map((t) => (
        <span
          key={t.id}
          title={t.detalle}
          className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${SEV[t.severidad]}`}
        >
          {t.label}
        </span>
      ))}
    </div>
  );
}
