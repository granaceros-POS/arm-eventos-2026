"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppData } from "@/hooks/useAppData";
import { useEditMode } from "@/hooks/useEditMode";
import { addEvento } from "@/lib/store";
import type { Evento } from "@/lib/types";

export default function NuevoEventoPage() {
  const router = useRouter();
  const { data, persist } = useAppData();
  const { editMode } = useEditMode();
  const [step, setStep] = useState(1);

  const [nombre, setNombre] = useState("");
  const [lineaId, setLineaId] = useState(data.lineas[0]?.id ?? 1);
  const [responsable, setResponsable] = useState("");
  const [fecha, setFecha] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [prioridad, setPrioridad] = useState<Evento["prioridad"]>("media");

  if (!editMode) {
    return (
      <div className="p-8 max-w-lg">
        <h1 className="text-xl font-bold mb-2">Nuevo evento</h1>
        <p className="text-slate-500 mb-4">Activa el modo edición con PIN 2026 para crear eventos.</p>
      </div>
    );
  }

  function crear() {
    if (!nombre.trim()) return alert("Nombre obligatorio");
    const next = addEvento(data, {
      nombre: nombre.trim(),
      linea_id: lineaId,
      responsable_arm: responsable,
      fecha_evento: fecha || undefined,
      descripcion,
      presupuesto_estimado: 0,
      estado: "borrador",
      prioridad,
    });
    persist(next);
    const ev = next.eventos[next.eventos.length - 1];
    router.push(`/eventos/${ev.id}`);
  }

  return (
    <div className="p-6 lg:p-8 max-w-xl">
      <h1 className="text-2xl font-bold mb-2">Nuevo evento</h1>
      <p className="text-slate-500 mb-8">Paso {step} de 2 — sin planillas, solo lo esencial.</p>

      {step === 1 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Nombre del evento *</label>
            <input
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Mesa técnica carga y logística"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Línea estratégica</label>
            <select
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl bg-white"
              value={lineaId}
              onChange={(e) => setLineaId(Number(e.target.value))}
            >
              {data.lineas.map((l) => (
                <option key={l.id} value={l.id}>{l.icono} {l.nombre}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Responsable ARM</label>
            <input
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
            />
          </div>
          <button
            onClick={() => setStep(2)}
            className="w-full py-3 bg-arm-blue text-white rounded-xl font-medium"
          >
            Continuar →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Fecha del evento</label>
            <input
              type="date"
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Prioridad</label>
            <select
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl bg-white"
              value={prioridad}
              onChange={(e) => setPrioridad(e.target.value as Evento["prioridad"])}
            >
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Descripción</label>
            <textarea
              className="mt-1 w-full px-4 py-3 border border-slate-200 rounded-xl"
              rows={4}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 py-3 border border-slate-200 rounded-xl">
              ← Atrás
            </button>
            <button onClick={crear} className="flex-1 py-3 bg-arm-blue text-white rounded-xl font-medium">
              Crear evento
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
