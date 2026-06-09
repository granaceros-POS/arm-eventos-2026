"use client";

import Link from "next/link";
import { useAppData } from "@/hooks/useAppData";
import { SeguimientoTable } from "@/components/SeguimientoTable";
import { tablaSeguimiento, exportSeguimientoCsv } from "@/lib/alertas";

export default function SeguimientoPage() {
  const { data } = useAppData();
  const filas = tablaSeguimiento(data);

  function descargarCsv() {
    const csv = exportSeguimientoCsv(filas);
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `seguimiento_arm_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1600px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-slate-500 hover:text-arm-blue">
            ← Tablero
          </Link>
          <h1 className="text-2xl font-bold text-arm-dark mt-2">Seguimiento operativo</h1>
          <p className="text-slate-500 mt-1">
            Estimado · comprometido · expediente · próxima acción — {data.eventos.length} eventos
          </p>
        </div>
        <button
          type="button"
          onClick={descargarCsv}
          className="text-sm px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-medium"
        >
          Exportar CSV
        </button>
      </header>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <SeguimientoTable filas={filas} />
      </section>
    </div>
  );
}
