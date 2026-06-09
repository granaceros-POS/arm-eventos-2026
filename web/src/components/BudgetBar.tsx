import { formatoPeso, pctPresupuesto } from "@/lib/calculos";

interface Props {
  presupuestoTotal: number;
  comprometido: number;
}

export function BudgetBar({ presupuestoTotal, comprometido }: Props) {
  const pct = pctPresupuesto(comprometido, presupuestoTotal);
  const color = pct >= 90 ? "bg-arm-red" : pct >= 70 ? "bg-arm-amber" : "bg-arm-green";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <p className="text-sm text-slate-500 mb-1">Presupuesto contrato 2026</p>
          <p className="text-3xl font-bold text-arm-dark">{formatoPeso(presupuestoTotal)}</p>
        </div>
        <div className="flex gap-8">
          <div>
            <p className="text-xs text-slate-500">Comprometido</p>
            <p className="text-xl font-semibold text-arm-blue">{formatoPeso(comprometido)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Disponible</p>
            <p className="text-xl font-semibold text-emerald-600">
              {formatoPeso(presupuestoTotal - comprometido)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Ocupación</p>
            <p className="text-xl font-semibold">{pct}%</p>
          </div>
        </div>
      </div>
      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}
