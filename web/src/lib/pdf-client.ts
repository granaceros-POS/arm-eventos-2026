import type { AppData, Evento, Item } from "./types";
import { listarCotizaciones } from "./store";
import { ETAPA_PDF } from "./expediente";

export async function descargarPdfArm(opts: {
  etapa: number;
  data: AppData;
  evento: Evento;
  items: Item[];
  extra?: string;
}): Promise<void> {
  const pdfEtapa = ETAPA_PDF[opts.etapa];
  if (!pdfEtapa) {
    alert("Este documento no tiene PDF automatizado.");
    return;
  }

  const cotizaciones = listarCotizaciones(opts.data, opts.evento.id).filter((c) => c.recibida);

  const res = await fetch("/api/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      etapa: pdfEtapa,
      evento: opts.evento,
      items: opts.items,
      cotizaciones,
      parametros: opts.data.parametros,
      extra: opts.extra ?? "",
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.error ?? "No se pudo generar el PDF. Verifique Python y ReportLab.");
    return;
  }

  const blob = await res.blob();
  const disp = res.headers.get("Content-Disposition");
  const match = disp?.match(/filename="(.+)"/);
  const filename = match?.[1] ?? `ARM-${opts.evento.codigo}.pdf`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
