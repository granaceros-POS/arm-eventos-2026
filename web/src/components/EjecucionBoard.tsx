"use client";

import type { AppData } from "@/lib/types";
import { PLAN_EJECUCION } from "@/lib/ejecucion";
import { formatoPeso } from "@/lib/calculos";
import { presupuestoTriple } from "@/lib/presupuesto";

type Props = { data: AppData };

export function EjecucionBoard({ data }: Props) {
  const totalPlan = PLAN_EJECUCION.reduce((s, p) => s + p.presupuesto_grupo, 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500 border-b text-xs">
            <th className="pb-2 pr-3">Línea estratégica</th>
            <th className="pb-2 pr-3">Tipo</th>
            <th className="pb-2 pr-3">Grupo / actividad</th>
            <th className="pb-2 pr-3">Ventana</th>
            <th className="pb-2 pr-3">Público</th>
            <th className="pb-2 pr-3">Alcance</th>
            <th className="pb-2 pr-3">Plan $</th>
            <th className="pb-2 pr-3">Real comp.</th>
            <th className="pb-2">% contrato</th>
          </tr>
        </thead>
        <tbody>
          {PLAN_EJECUCION.map((fila, i) => {
            const linea = data.lineas.find((l) => fila.linea.startsWith(l.nombre.split(" ")[0]) || l.nombre === fila.linea);
            let realComp = 0;
            if (linea) {
              data.eventos
                .filter((e) => e.linea_id === linea.id)
                .forEach((ev) => {
                  realComp += presupuestoTriple(data, ev).comprometido;
                });
            }
            const pctContrato = (fila.presupuesto_grupo / data.parametros.presupuesto_total) * 100;
            return (
              <tr key={i} className="border-b border-slate-50">
                <td className="py-2.5 pr-3 font-medium">{linea?.icono} {fila.linea.split(" ")[0]}…</td>
                <td className="py-2.5 pr-3 text-xs">{fila.tipo_evento}</td>
                <td className="py-2.5 pr-3">{fila.nombre_grupo}</td>
                <td className="py-2.5 pr-3 text-xs">{fila.ventana}</td>
                <td className="py-2.5 pr-3 text-xs">{fila.publico_objetivo}</td>
                <td className="py-2.5 pr-3 text-xs">{fila.alcance_esperado}</td>
                <td className="py-2.5 pr-3 whitespace-nowrap">{formatoPeso(fila.presupuesto_grupo)}</td>
                <td className="py-2.5 pr-3 whitespace-nowrap text-arm-blue">{linea ? formatoPeso(realComp) : "—"}</td>
                <td className="py-2.5">{pctContrato.toFixed(1)}%</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="font-semibold text-arm-dark border-t">
            <td colSpan={6} className="pt-3">Total plan ejecución</td>
            <td className="pt-3">{formatoPeso(totalPlan)}</td>
            <td colSpan={2} className="pt-3 text-xs text-slate-500 font-normal">
              Licitación {formatoPeso(data.parametros.presupuesto_total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
