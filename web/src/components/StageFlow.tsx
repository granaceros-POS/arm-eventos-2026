"use client";

import { useState } from "react";
import type { AppData, Evento, Item, Etapa, Cotizacion } from "@/lib/types";
import { useEditMode } from "@/hooks/useEditMode";
import { useRol } from "@/hooks/useRol";
import { puedeEditarFlujo } from "@/lib/roles";
import { ETAPAS_ACCION, CATEGORIAS } from "@/lib/constants";
import { calcularCostoEvento, subtotalItems, formatoPeso } from "@/lib/calculos";
import {
  puedeCompletarEtapa,
  completarEtapa,
  saveItems,
  saveCotizaciones,
  listarCotizaciones,
  updateEvento,
} from "@/lib/store";

import { PLANTILLAS_ITEMS } from "@/lib/seed-events";
import {
  REQUERIMIENTOS_ESTANDAR,
  requerimientosSugeridos,
  itemsDesdeRequerimientos,
  labelRequerimiento,
} from "@/lib/requerimientos";
import { cumplimientoExpediente } from "@/lib/expediente";
import { descargarPdfArm } from "@/lib/pdf-client";
import { ETAPA_PDF } from "@/lib/expediente";

type Props = {
  data: AppData;
  evento: Evento;
  etapas: Etapa[];
  items: Item[];
  onPersist: (next: AppData) => void;
  wizard?: boolean;
};

const inputCls =
  "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm disabled:bg-slate-50 disabled:text-slate-500";
const btnPrimary =
  "px-4 py-2 bg-arm-blue text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed";
const btnSecondary =
  "px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50";

export function StageFlow({ data, evento, etapas, items, onPersist, wizard = true }: Props) {
  const { editMode } = useEditMode();
  const { rol } = useRol();
  const canEdit = puedeEditarFlujo(rol, editMode);
  const sorted = [...etapas].sort((a, b) => a.numero - b.numero);
  const costo = calcularCostoEvento(
    subtotalItems(items),
    data.parametros.pct_intermediacion,
    data.parametros.pct_iva
  );

  function finish(etapaId: number, numero: number, opts?: Parameters<typeof completarEtapa>[2]) {
    try {
      onPersist(completarEtapa(data, etapaId, { ...opts, rol }));
    } catch (e) {
      alert(e instanceof Error ? e.message : "No se pudo avanzar");
    }
  }

  if (wizard) {
    const doneCount = sorted.filter((e) => e.estado === "completado").length;
    const activeEt =
      sorted.find((e) => e.estado === "pendiente" && puedeCompletarEtapa(data, evento.id, e.numero)) ??
      sorted.find((e) => e.estado === "pendiente") ??
      sorted[sorted.length - 1];
    const done = activeEt.estado === "completado";
    const unlocked = puedeCompletarEtapa(data, evento.id, activeEt.numero);
    const meta = ETAPAS_ACCION[activeEt.numero];

    return (
      <div>
        <div className="flex gap-1 mb-2">
          {sorted.map((s) => (
            <div
              key={s.id}
              title={`${s.numero}. ${s.nombre}`}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s.estado === "completado"
                  ? "bg-emerald-500"
                  : s.id === activeEt.id
                    ? "bg-arm-blue"
                    : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-slate-500 mb-4">{doneCount}/10 pasos completados</p>

        <div className="rounded-2xl border border-arm-blue bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-blue-50/50">
            <p className="text-xs text-arm-blue font-mono font-semibold">Paso {activeEt.numero} de 10</p>
            <h3 className="text-lg font-bold text-arm-dark mt-0.5">{activeEt.nombre}</h3>
            {meta && <p className="text-sm text-slate-600 mt-1">{meta.hint}</p>}
            {done && (
              <span className="inline-block mt-2 text-xs text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full">
                ✓ Completado
              </span>
            )}
          </div>
          <div className="p-5">
            {(done || unlocked) && (
              <StepBody
                numero={activeEt.numero}
                done={done}
                editMode={canEdit}
                data={data}
                evento={evento}
                items={items}
                costo={costo}
                etapa={activeEt}
                onPersist={onPersist}
                onFinish={(opts) => finish(activeEt.id, activeEt.numero, opts)}
              />
            )}
            {!done && !unlocked && (
              <p className="text-sm text-slate-500">Completa el paso anterior para continuar.</p>
            )}
          </div>
        </div>

        {doneCount > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-slate-500 hover:text-arm-blue">
              Ver {doneCount} paso(s) completado(s)
            </summary>
            <ol className="mt-3 space-y-2 pl-4 border-l-2 border-emerald-200">
              {sorted
                .filter((e) => e.estado === "completado")
                .map((e) => (
                  <li key={e.id} className="text-slate-600">
                    <span className="font-medium text-emerald-700">✓ {e.numero}.</span> {e.nombre}
                    {e.fecha_completado && (
                      <span className="text-xs text-slate-400 ml-2">
                        {new Date(e.fecha_completado).toLocaleDateString("es-CO")}
                      </span>
                    )}
                  </li>
                ))}
            </ol>
          </details>
        )}
      </div>
    );
  }

  return (
    <ol className="relative border-l-2 border-slate-200 ml-3">
      {sorted.map((et, idx) => {
        const done = et.estado === "completado";
        const unlocked = puedeCompletarEtapa(data, evento.id, et.numero);
        const active = !done && unlocked;
        const meta = ETAPAS_ACCION[et.numero];

        return (
          <li key={et.id} className="relative pl-8 pb-10 last:pb-0">
            <span
              className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 ${
                done
                  ? "bg-emerald-500 border-emerald-500"
                  : active
                    ? "bg-white border-arm-blue ring-2 ring-blue-100"
                    : "bg-slate-100 border-slate-300"
              }`}
            />
            <div
              className={`rounded-xl border overflow-hidden ${
                done
                  ? "bg-emerald-50/40 border-emerald-100"
                  : active
                    ? "bg-white border-arm-blue shadow-sm"
                    : "bg-slate-50 border-slate-200 opacity-70"
              }`}
            >
              <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400 font-mono">Paso {et.numero} de 10</p>
                  <p className="font-semibold text-arm-dark">{et.nombre}</p>
                  {meta && <p className="text-xs text-slate-500 mt-0.5">{meta.hint}</p>}
                </div>
                {done && (
                  <span className="text-xs text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full font-medium">
                    ✓ {et.fecha_completado ? new Date(et.fecha_completado).toLocaleDateString("es-CO") : "Hecho"}
                  </span>
                )}
                {!done && !unlocked && (
                  <span className="text-xs text-slate-400">🔒 Completa el paso anterior</span>
                )}
              </div>

              {(active || done) && (
                <div className="p-4">
                  <StepBody
                    numero={et.numero}
                    done={done}
                    editMode={canEdit}
                    data={data}
                    evento={evento}
                    items={items}
                    costo={costo}
                    etapa={et}
                    onPersist={onPersist}
                    onFinish={(opts) => finish(et.id, et.numero, opts)}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function StepBody({
  numero,
  done,
  editMode,
  data,
  evento,
  items,
  costo,
  etapa,
  onPersist,
  onFinish,
}: {
  numero: number;
  done: boolean;
  editMode: boolean;
  data: AppData;
  evento: Evento;
  items: Item[];
  costo: ReturnType<typeof calcularCostoEvento>;
  etapa: Etapa;
  onPersist: (next: AppData) => void;
  onFinish: (opts?: Parameters<typeof completarEtapa>[2]) => void;
}) {
  const meta = ETAPAS_ACCION[numero];
  const disabled = done || !editMode;

  if (numero === 1) {
    return (
      <Step1 evento={evento} disabled={disabled} onFinish={onFinish} data={data} onPersist={onPersist} meta={meta} items={items} />
    );
  }
  if (numero === 2) {
    return <Step2 evento={evento} disabled={disabled} onFinish={onFinish} meta={meta} data={data} items={items} />;
  }
  if (numero === 3) {
    return (
      <Step3
        data={data}
        evento={evento}
        eventoId={evento.id}
        items={items}
        disabled={disabled}
        onPersist={onPersist}
        onFinish={onFinish}
        meta={meta}
      />
    );
  }
  if (numero === 4) {
    return (
      <Step4 data={data} evento={evento} eventoId={evento.id} items={items} disabled={disabled} onPersist={onPersist} onFinish={onFinish} meta={meta} />
    );
  }
  if (numero === 5) {
    return (
      <Step5 data={data} evento={evento} eventoId={evento.id} items={items} disabled={disabled} onPersist={onPersist} onFinish={onFinish} meta={meta} />
    );
  }
  if (numero === 6) {
    return <Step6 items={items} costo={costo} params={data.parametros} disabled={disabled} onFinish={onFinish} meta={meta} evento={evento} data={data} />;
  }
  if (numero === 7) {
    return <Step7 evento={evento} items={items} data={data} disabled={disabled} onPersist={onPersist} onFinish={onFinish} meta={meta} eventoId={evento.id} />;
  }
  if (numero === 8) {
    return <Step8 evento={evento} disabled={disabled} onFinish={onFinish} meta={meta} data={data} items={items} />;
  }
  if (numero === 9) {
    return <Step9 items={items} costo={costo} evento={evento} disabled={disabled} onFinish={onFinish} meta={meta} data={data} />;
  }
  if (numero === 10) {
    return <Step10 evento={evento} costo={costo} disabled={disabled} onFinish={onFinish} meta={meta} data={data} items={items} />;
  }
  return null;
}

function DocButton({
  label,
  etapaNum,
  data,
  evento,
  items,
}: {
  label?: string;
  etapaNum: number;
  data: AppData;
  evento: Evento;
  items: Item[];
}) {
  if (!label || !ETAPA_PDF[etapaNum]) return null;
  return (
    <button
      type="button"
      className={btnSecondary}
      onClick={() => descargarPdfArm({ etapa: etapaNum, data, evento, items })}
    >
      📄 {label}
    </button>
  );
}

function StepActions({
  meta,
  disabled,
  onAction,
  canProceed,
  etapaNum,
  pdfCtx,
}: {
  meta: (typeof ETAPAS_ACCION)[number];
  disabled: boolean;
  onAction: () => void;
  canProceed?: boolean;
  etapaNum: number;
  pdfCtx: { data: AppData; evento: Evento; items: Item[] };
}) {
  const ok = canProceed !== false;
  return (
    <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
      <DocButton label={meta.doc} etapaNum={etapaNum} {...pdfCtx} />
      {!disabled && (
        <button type="button" className={btnPrimary} disabled={!ok} onClick={onAction}>
          {meta.boton}
        </button>
      )}
    </div>
  );
}

function Step1({
  evento,
  disabled,
  onFinish,
  data,
  onPersist,
  meta,
  items,
}: {
  evento: Evento;
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  data: AppData;
  onPersist: (n: AppData) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  items: Item[];
}) {
  const [form, setForm] = useState({
    nombre: evento.nombre,
    responsable_arm: evento.responsable_arm ?? "",
    dependencia_solicitante: evento.dependencia_solicitante ?? "",
    fecha_evento: evento.fecha_evento ?? "",
    municipio: evento.municipio ?? "",
    descripcion: evento.descripcion ?? "",
    objetivo: evento.objetivo ?? "",
    aforo_estimado: evento.aforo_estimado ?? 0,
    perfil_asistentes: evento.perfil_asistentes ?? "",
    invitados_especiales: evento.invitados_especiales ?? "",
    publico_objetivo: evento.publico_objetivo ?? "",
    alcance_esperado: evento.alcance_esperado ?? "",
    ventana_temporal: evento.ventana_temporal ?? "",
    tipo_gasto: evento.tipo_gasto ?? "funcionamiento",
  });

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 text-sm mb-4">
        {disabled ? (
          <>
            <Field label="Evento" value={evento.nombre} className="col-span-2" />
            <Field label="Dependencia" value={evento.dependencia_solicitante} />
            <Field label="Responsable" value={evento.responsable_arm} />
            <Field label="Fecha" value={evento.fecha_evento} />
            <Field label="Municipio" value={evento.municipio} />
            <Field label="Tipo gasto" value={evento.tipo_gasto} />
            <Field label="Aforo" value={evento.aforo_estimado?.toString()} />
            <Field label="Público objetivo" value={evento.publico_objetivo} />
            <Field label="Perfil asistentes" value={evento.perfil_asistentes} />
            <Field label="Invitados especiales" value={evento.invitados_especiales} className="col-span-2" />
            <Field label="Alcance esperado" value={evento.alcance_esperado} className="col-span-2" />
            <Field label="Objetivo" value={evento.objetivo} className="col-span-2" />
            <Field label="Descripción" value={evento.descripcion} className="col-span-2" />
          </>
        ) : (
          <>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Nombre del evento</span>
              <input className={inputCls} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </label>
            <label>
              <span className="text-xs text-slate-500">Dependencia solicitante</span>
              <input className={inputCls} value={form.dependencia_solicitante} onChange={(e) => setForm({ ...form, dependencia_solicitante: e.target.value })} />
            </label>
            <label>
              <span className="text-xs text-slate-500">Responsable ARM</span>
              <input className={inputCls} value={form.responsable_arm} onChange={(e) => setForm({ ...form, responsable_arm: e.target.value })} />
            </label>
            <label>
              <span className="text-xs text-slate-500">Fecha</span>
              <input type="date" className={inputCls} value={form.fecha_evento} onChange={(e) => setForm({ ...form, fecha_evento: e.target.value })} />
            </label>
            <label>
              <span className="text-xs text-slate-500">Municipio</span>
              <input className={inputCls} value={form.municipio} onChange={(e) => setForm({ ...form, municipio: e.target.value })} />
            </label>
            <label>
              <span className="text-xs text-slate-500">Tipo de gasto</span>
              <select className={inputCls} value={form.tipo_gasto} onChange={(e) => setForm({ ...form, tipo_gasto: e.target.value as typeof form.tipo_gasto })}>
                <option value="funcionamiento">Funcionamiento</option>
                <option value="inversion">Inversión</option>
                <option value="contingencia">Contingencia</option>
              </select>
            </label>
            <label>
              <span className="text-xs text-slate-500">Aforo estimado</span>
              <input type="number" className={inputCls} value={form.aforo_estimado} onChange={(e) => setForm({ ...form, aforo_estimado: Number(e.target.value) })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Público objetivo</span>
              <input className={inputCls} value={form.publico_objetivo} onChange={(e) => setForm({ ...form, publico_objetivo: e.target.value })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Perfil de asistentes</span>
              <input className={inputCls} value={form.perfil_asistentes} onChange={(e) => setForm({ ...form, perfil_asistentes: e.target.value })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Invitados especiales</span>
              <input className={inputCls} value={form.invitados_especiales} onChange={(e) => setForm({ ...form, invitados_especiales: e.target.value })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Alcance esperado</span>
              <input className={inputCls} value={form.alcance_esperado} onChange={(e) => setForm({ ...form, alcance_esperado: e.target.value })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Objetivo institucional</span>
              <textarea className={inputCls} rows={2} value={form.objetivo} onChange={(e) => setForm({ ...form, objetivo: e.target.value })} />
            </label>
            <label className="col-span-2">
              <span className="text-xs text-slate-500">Descripción</span>
              <textarea className={inputCls} rows={2} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
            </label>
          </>
        )}
      </dl>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={!!form.nombre.trim()}
        etapaNum={1}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          onPersist(updateEvento(data, evento.id, form));
          onFinish({ eventoPatch: form, dato_extra: "Solicitud confirmada" });
        }}
      />
    </>
  );
}

function Step2({
  evento,
  disabled,
  onFinish,
  meta,
  data,
  items,
}: {
  evento: Evento;
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  data: AppData;
  items: Item[];
}) {
  const [rad, setRad] = useState(evento.numero_radicado ?? "");
  const [fecha, setFecha] = useState(evento.fecha_radicado ?? "");

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label>
          <span className="text-xs text-slate-500">Número de radicado *</span>
          <input disabled={disabled} className={inputCls} value={rad} onChange={(e) => setRad(e.target.value)} placeholder="Ej: RAD-2026-0042" />
        </label>
        <label>
          <span className="text-xs text-slate-500">Fecha de radicado *</span>
          <input disabled={disabled} type="date" className={inputCls} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={!!rad.trim() && !!fecha}
        etapaNum={2}
        pdfCtx={{ data, evento, items }}
        onAction={() =>
          onFinish({
            eventoPatch: { numero_radicado: rad, fecha_radicado: fecha },
            dato_extra: `Radicado ${rad} — ${fecha}`,
          })
        }
      />
    </>
  );
}

function Step3({
  data,
  evento,
  eventoId,
  items,
  disabled,
  onPersist,
  onFinish,
  meta,
}: {
  data: AppData;
  evento: Evento;
  eventoId: number;
  items: Item[];
  disabled: boolean;
  onPersist: (n: AppData) => void;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
}) {
  const [draft, setDraft] = useState<Item[]>(items.length ? items : [emptyItem(eventoId)]);
  const sugeridos = requerimientosSugeridos(evento.tipo_actividad, evento.servicios_requeridos);
  const [reqSel, setReqSel] = useState<string[]>(
    evento.servicios_requeridos?.length ? evento.servicios_requeridos : sugeridos
  );

  function update(idx: number, patch: Partial<Item>) {
    setDraft((d) => d.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function saveDraft() {
    const valid = draft.filter((it) => it.nombre.trim());
    onPersist(
      saveItems(
        data,
        eventoId,
        valid.map(({ categoria, nombre, cantidad, costo_unitario, especificaciones, proveedor, disponible }) => ({
          categoria,
          nombre,
          cantidad,
          costo_unitario,
          especificaciones,
          proveedor,
          disponible,
        }))
      )
    );
    return valid;
  }

  const validCount = draft.filter((it) => it.nombre.trim()).length;

  return (
    <>
      <p className="text-xs text-slate-600 mb-3 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
        Aquí defines qué le pides al operador. Marca requerimientos estándar o usa plantillas; alimentan la OS y el costeo.
      </p>
      {!disabled && (
        <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
          <p className="text-xs font-semibold text-slate-600 mb-2">Checklist de requerimientos</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {REQUERIMIENTOS_ESTANDAR.map((r) => (
              <label key={r.id} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={reqSel.includes(r.id)}
                  onChange={(e) => {
                    const next = e.target.checked ? [...reqSel, r.id] : reqSel.filter((x) => x !== r.id);
                    setReqSel(next);
                  }}
                />
                {r.label}
              </label>
            ))}
          </div>
          <button
            type="button"
            className={`mt-3 ${btnSecondary}`}
            onClick={() => {
              const nuevos = itemsDesdeRequerimientos(eventoId, reqSel, evento.tipo_actividad);
              setDraft(
                nuevos.map((t) => ({
                  ...emptyItem(eventoId),
                  ...t,
                }))
              );
              onPersist(updateEvento(data, eventoId, { servicios_requeridos: reqSel }));
            }}
          >
            Generar ítems desde checklist ({reqSel.length})
          </button>
        </div>
      )}
      {!disabled && reqSel.length > 0 && (
        <p className="text-[10px] text-slate-400 mb-2">
          Seleccionados: {reqSel.map(labelRequerimiento).join(", ")}
        </p>
      )}
      {!disabled && (
        <div className="flex flex-wrap gap-2 mb-3">
          {Object.entries(PLANTILLAS_ITEMS).map(([key, tpl]) => (
            <button
              key={key}
              type="button"
              className={btnSecondary}
              onClick={() =>
                setDraft(
                  tpl.map((t) => ({
                    ...emptyItem(eventoId),
                    ...t,
                    disponible: false,
                  }))
                )
              }
            >
              + {key.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-3">
        {draft.map((it, idx) => (
          <div key={idx} className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <input
              disabled={disabled}
              className={`col-span-2 ${inputCls}`}
              placeholder="Servicio / ítem *"
              value={it.nombre}
              onChange={(e) => update(idx, { nombre: e.target.value })}
            />
            <select disabled={disabled} className={inputCls} value={it.categoria} onChange={(e) => update(idx, { categoria: e.target.value })}>
              {CATEGORIAS.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <input disabled={disabled} type="number" className={inputCls} placeholder="Cantidad" value={it.cantidad} onChange={(e) => update(idx, { cantidad: Number(e.target.value) })} />
            <input disabled={disabled} type="number" className={inputCls} placeholder="Costo unitario (ref.)" value={it.costo_unitario} onChange={(e) => update(idx, { costo_unitario: Number(e.target.value) })} />
            <input disabled={disabled} className={`col-span-2 ${inputCls}`} placeholder="Especificaciones técnicas" value={it.especificaciones ?? ""} onChange={(e) => update(idx, { especificaciones: e.target.value })} />
          </div>
        ))}
      </div>
      {!disabled && (
        <button type="button" className={`mt-2 ${btnSecondary}`} onClick={() => setDraft([...draft, emptyItem(eventoId)])}>
          + Agregar ítem
        </button>
      )}
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={validCount > 0}
        etapaNum={3}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          const valid = saveDraft();
          if (valid.length === 0) return alert("Agrega al menos un ítem");
          onPersist(updateEvento(data, eventoId, { servicios_requeridos: reqSel }));
          onFinish({ dato_extra: `${valid.length} ítems enviados al operador` });
        }}
      />
    </>
  );
}

function Step4({
  data,
  evento,
  eventoId,
  items,
  disabled,
  onPersist,
  onFinish,
  meta,
}: {
  data: AppData;
  evento: Evento;
  eventoId: number;
  items: Item[];
  disabled: boolean;
  onPersist: (n: AppData) => void;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
}) {
  const cots = listarCotizaciones(data, eventoId);
  const [draft, setDraft] = useState(cots);

  function updateCot(idx: number, patch: Partial<Cotizacion>) {
    setDraft((d) => d.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  }

  const recibidas = draft.filter((c) => c.recibida && c.proveedor_nombre.trim()).length;

  return (
    <>
      <p className="text-xs text-slate-600 mb-3">Registra las 3 cotizaciones que entrega el operador logístico.</p>
      {draft.map((c, idx) => (
        <div key={idx} className="mb-3 p-3 border border-slate-200 rounded-lg">
          <p className="text-xs font-semibold text-slate-500 mb-2">Cotización {idx + 1}</p>
          <div className="grid grid-cols-2 gap-2">
            <input disabled={disabled} className={inputCls} placeholder="Nombre proveedor *" value={c.proveedor_nombre} onChange={(e) => updateCot(idx, { proveedor_nombre: e.target.value })} />
            <input disabled={disabled} className={inputCls} placeholder="NIT" value={c.nit ?? ""} onChange={(e) => updateCot(idx, { nit: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 mt-2 text-sm">
            <input disabled={disabled} type="checkbox" checked={c.recibida} onChange={(e) => updateCot(idx, { recibida: e.target.checked })} />
            Cotización recibida
          </label>
        </div>
      ))}
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={recibidas >= 3}
        etapaNum={4}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          onPersist(
            saveCotizaciones(
              data,
              eventoId,
              draft.map(({ numero, proveedor_nombre, nit, total, items: ci, recibida, recomendado, justificacion }) => ({
                numero,
                proveedor_nombre,
                nit,
                total,
                items: ci.length ? ci : items.map((it) => ({ nombre: it.nombre, precio: 0 })),
                recibida,
                recomendado,
                justificacion,
              }))
            )
          );
          onFinish({ dato_extra: "3 cotizaciones recibidas" });
        }}
      />
    </>
  );
}

function Step5({
  data,
  evento,
  eventoId,
  items,
  disabled,
  onPersist,
  onFinish,
  meta,
}: {
  data: AppData;
  evento: Evento;
  eventoId: number;
  items: Item[];
  disabled: boolean;
  onPersist: (n: AppData) => void;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
}) {
  const cots = listarCotizaciones(data, eventoId);
  const [draft, setDraft] = useState(
    cots.map((c) => ({
      ...c,
      items: c.items.length ? c.items : items.map((it) => ({ nombre: it.nombre, precio: 0 })),
    }))
  );
  const [recomendado, setRecomendado] = useState(cots.findIndex((c) => c.recomendado) + 1 || 1);
  const [just, setJust] = useState(cots.find((c) => c.recomendado)?.justificacion ?? "");

  function setPrecio(cotIdx: number, itemIdx: number, precio: number) {
    setDraft((d) =>
      d.map((c, i) => {
        if (i !== cotIdx) return c;
        const newItems = c.items.map((it, j) => (j === itemIdx ? { ...it, precio } : it));
        return { ...c, items: newItems, total: newItems.reduce((s, it) => s + it.precio, 0) };
      })
    );
  }

  const provName = draft[recomendado - 1]?.proveedor_nombre || `Proveedor ${recomendado}`;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100">
              <th className="text-left p-2 border">Servicio</th>
              {draft.map((c, i) => (
                <th key={i} className="p-2 border min-w-[100px]">{c.proveedor_nombre || `Prov. ${i + 1}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(items.length ? items : [{ nombre: "—" }]).map((it, itemIdx) => (
              <tr key={itemIdx}>
                <td className="p-2 border font-medium">{it.nombre}</td>
                {draft.map((c, cotIdx) => (
                  <td key={cotIdx} className="p-1 border">
                    <input
                      disabled={disabled}
                      type="number"
                      className="w-full px-1 py-1 border rounded text-right"
                      value={c.items[itemIdx]?.precio ?? 0}
                      onChange={(e) => setPrecio(cotIdx, itemIdx, Number(e.target.value))}
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="font-semibold bg-slate-50">
              <td className="p-2 border">TOTAL</td>
              {draft.map((c, i) => (
                <td key={i} className="p-2 border text-right">{formatoPeso(c.total || c.items.reduce((s, it) => s + it.precio, 0))}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid gap-2">
        <label className="text-sm">
          <span className="text-xs text-slate-500">Cotización recomendada *</span>
          <select disabled={disabled} className={inputCls} value={recomendado} onChange={(e) => setRecomendado(Number(e.target.value))}>
            {draft.map((c, i) => (
              <option key={i} value={i + 1}>{c.proveedor_nombre || `Proveedor ${i + 1}`}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-xs text-slate-500">Justificación *</span>
          <textarea
            disabled={disabled}
            className={inputCls}
            rows={2}
            value={just || `Se recomienda ${provName} por cumplir especificaciones y mejor relación costo-beneficio.`}
            onChange={(e) => setJust(e.target.value)}
          />
        </label>
      </div>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={!!just.trim() || !!provName}
        etapaNum={5}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          const finalJust = just || `Se recomienda ${provName} por cumplir especificaciones y mejor relación costo-beneficio.`;
          const toSave = draft.map((c, i) => ({
            ...c,
            recomendado: i === recomendado - 1,
            justificacion: i === recomendado - 1 ? finalJust : c.justificacion,
            total: c.items.reduce((s, it) => s + it.precio, 0),
          }));
          onPersist(saveCotizaciones(data, eventoId, toSave));
          onFinish({ dato_extra: `Recomendado: ${provName}` });
        }}
      />
    </>
  );
}

function Step6({
  items,
  costo,
  params,
  disabled,
  onFinish,
  meta,
  evento,
  data,
}: {
  items: Item[];
  costo: ReturnType<typeof calcularCostoEvento>;
  params: AppData["parametros"];
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  evento: Evento;
  data: AppData;
}) {
  return (
    <>
      <div className="bg-slate-50 rounded-lg p-4 text-sm space-y-1 mb-3 border border-slate-200">
        <p className="font-semibold text-arm-dark mb-2">Desglose financiero aprobado</p>
        <p>Subtotal ítems: <strong>{formatoPeso(costo.subtotal_items)}</strong></p>
        <p>Intermediación ({params.pct_intermediacion}%): {formatoPeso(costo.intermediacion)}</p>
        <p>IVA ({params.pct_iva}%): {formatoPeso(costo.iva)}</p>
        <p className="text-lg font-bold text-arm-blue pt-2 border-t border-slate-200">TOTAL OS: {formatoPeso(costo.total)}</p>
      </div>
      <p className="text-xs font-semibold text-slate-500 mb-2">Servicios autorizados ({items.length})</p>
      <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
        {items.map((it, i) => (
          <li key={i} className="flex justify-between py-1 border-b border-slate-100">
            <span>{it.nombre} ×{it.cantidad}</span>
            <span className="text-slate-500">{formatoPeso(it.cantidad * it.costo_unitario)}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-amber-700 mt-2">⚠ El operador no debe iniciar sin esta orden firmada.</p>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={items.length > 0 && costo.total > 0}
        etapaNum={6}
        pdfCtx={{ data, evento, items }}
        onAction={() => onFinish({ dato_extra: `OS ${evento.codigo} — ${formatoPeso(costo.total)}` })}
      />
    </>
  );
}

function Step7({
  evento,
  items,
  data,
  eventoId,
  disabled,
  onPersist,
  onFinish,
  meta,
}: {
  evento: Evento;
  items: Item[];
  data: AppData;
  eventoId: number;
  disabled: boolean;
  onPersist: (n: AppData) => void;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
}) {
  const [asist, setAsist] = useState(evento.asistentes_reales ?? evento.aforo_estimado ?? 0);
  const [noved, setNoved] = useState(evento.novedades_ejecucion ?? "");
  const [prestados, setPrestados] = useState<Record<number, boolean>>(
    Object.fromEntries(items.map((it) => [it.id, it.disponible]))
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <label>
          <span className="text-xs text-slate-500">Asistentes reales</span>
          <input disabled={disabled} type="number" className={inputCls} value={asist} onChange={(e) => setAsist(Number(e.target.value))} />
        </label>
        <label>
          <span className="text-xs text-slate-500">Estimado</span>
          <input disabled className={inputCls} value={evento.aforo_estimado ?? "—"} />
        </label>
      </div>
      <label className="block mb-3">
        <span className="text-xs text-slate-500">Novedades / observaciones</span>
        <textarea disabled={disabled} className={inputCls} rows={2} value={noved} onChange={(e) => setNoved(e.target.value)} />
      </label>
      <p className="text-xs font-semibold text-slate-500 mb-2">¿Se prestó cada servicio?</p>
      {items.map((it) => (
        <label key={it.id} className="flex items-center gap-2 text-sm py-1">
          <input
            disabled={disabled}
            type="checkbox"
            checked={prestados[it.id] ?? false}
            onChange={(e) => setPrestados({ ...prestados, [it.id]: e.target.checked })}
          />
          {it.nombre}
        </label>
      ))}
      <StepActions
        meta={meta}
        disabled={disabled}
        etapaNum={7}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          const updatedItems = items.map((it) => ({ ...it, disponible: prestados[it.id] ?? false }));
          onPersist(saveItems(data, eventoId, updatedItems));
          onFinish({
            eventoPatch: { asistentes_reales: asist, novedades_ejecucion: noved },
            dato_extra: `${asist} asistentes. ${noved || "Sin novedades"}`,
          });
        }}
      />
    </>
  );
}

function Step8({
  evento,
  disabled,
  onFinish,
  meta,
  data,
  items,
}: {
  evento: Evento;
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  data: AppData;
  items: Item[];
}) {
  const [notas, setNotas] = useState(evento.evidencias_notas ?? "");
  const [urlsText, setUrlsText] = useState((evento.evidencias_urls ?? []).join("\n"));

  return (
    <>
      <p className="text-xs text-slate-500 mb-2">Puedes completar este paso en paralelo con la ejecución (desde paso 6).</p>
      <label className="block mb-3">
        <span className="text-xs text-slate-500">URLs de evidencia (una por línea)</span>
        <textarea
          disabled={disabled}
          className={inputCls}
          rows={3}
          placeholder="https://drive.google.com/...&#10;https://..."
          value={urlsText}
          onChange={(e) => setUrlsText(e.target.value)}
        />
      </label>
      <label className="block mb-3">
        <span className="text-xs text-slate-500">Notas / descripción de evidencias</span>
        <textarea
          disabled={disabled}
          className={inputCls}
          rows={3}
          placeholder="Descripción de fotos, actas escaneadas, carpetas compartidas…"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </label>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={!!notas.trim() || urlsText.split("\n").some((u) => u.trim().startsWith("http"))}
        etapaNum={8}
        pdfCtx={{ data, evento, items }}
        onAction={() => {
          const urls = urlsText
            .split("\n")
            .map((u) => u.trim())
            .filter((u) => u.length > 0);
          onFinish({
            eventoPatch: { evidencias_notas: notas, evidencias_urls: urls },
            dato_extra: `${urls.length} enlace(s) · ${notas.slice(0, 80)}`,
          });
        }}
      />
    </>
  );
}

function Step9({
  items,
  costo,
  evento,
  disabled,
  onFinish,
  meta,
  data,
}: {
  items: Item[];
  costo: ReturnType<typeof calcularCostoEvento>;
  evento: Evento;
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  data: AppData;
}) {
  return (
    <>
      <div className="text-sm mb-3">
        <p>Valor aprobado (OS): <strong>{formatoPeso(costo.total)}</strong></p>
        <p>Evento: {evento.nombre}</p>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="text-left p-2">Ítem</th>
            <th className="p-2">Prestado</th>
            <th className="p-2">Cumplimiento</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id} className="border-t">
              <td className="p-2">{it.nombre}</td>
              <td className="p-2 text-center">{it.disponible ? "Sí" : "No"}</td>
              <td className="p-2 text-center">{it.disponible ? "✓ Conforme" : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <StepActions
        meta={meta}
        disabled={disabled}
        etapaNum={9}
        pdfCtx={{ data, evento, items }}
        onAction={() => onFinish({ dato_extra: `Recibo conforme — ${formatoPeso(costo.total)}` })}
      />
    </>
  );
}

function Step10({
  evento,
  costo,
  disabled,
  onFinish,
  meta,
  data,
  items,
}: {
  evento: Evento;
  costo: ReturnType<typeof calcularCostoEvento>;
  disabled: boolean;
  onFinish: (o?: Parameters<typeof completarEtapa>[2]) => void;
  meta: (typeof ETAPAS_ACCION)[number];
  data: AppData;
  items: Item[];
}) {
  const [ref, setRef] = useState(evento.referencia_pago ?? "");
  const [valor, setValor] = useState(evento.valor_pagado ?? costo.total);
  const [fecha, setFecha] = useState(evento.fecha_pago ?? "");
  const expPct = cumplimientoExpediente(data, evento);
  const etapa9 = data.etapas.find((e) => e.evento_id === evento.id && e.numero === 9);
  const paso9Ok = etapa9?.estado === "completado";
  const expOk = expPct >= 75;
  const puedePagar = paso9Ok && expOk && !!ref.trim() && valor > 0 && !!fecha;

  return (
    <>
      <div className={`text-sm mb-4 p-3 rounded-lg border ${expOk && paso9Ok ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
        <p className="font-medium text-arm-dark">Validación de pago</p>
        <ul className="text-xs mt-2 space-y-1">
          <li>{paso9Ok ? "✓" : "○"} Acta de recibo (paso 9) completada</li>
          <li>{expOk ? "✓" : "○"} Expediente documental ≥ 75% (actual: {expPct}%)</li>
        </ul>
        {!expOk && (
          <p className="text-xs text-amber-800 mt-2">
            Completa documentos en la pestaña Expediente antes de registrar el pago.
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2">
          <span className="text-xs text-slate-500">Referencia / número de pago *</span>
          <input disabled={disabled} className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} />
        </label>
        <label>
          <span className="text-xs text-slate-500">Valor pagado *</span>
          <input disabled={disabled} type="number" className={inputCls} value={valor} onChange={(e) => setValor(Number(e.target.value))} />
        </label>
        <label>
          <span className="text-xs text-slate-500">Fecha de pago *</span>
          <input disabled={disabled} type="date" className={inputCls} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>
      <StepActions
        meta={meta}
        disabled={disabled}
        canProceed={puedePagar}
        etapaNum={10}
        pdfCtx={{ data, evento, items }}
        onAction={() =>
          onFinish({
            eventoPatch: { referencia_pago: ref, valor_pagado: valor, fecha_pago: fecha },
            dato_extra: `Pago ${ref} — ${formatoPeso(valor)}`,
          })
        }
      />
    </>
  );
}

function Field({ label, value, className = "" }: { label: string; value?: string | null; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}

function emptyItem(eventoId: number): Item {
  return {
    id: -1,
    evento_id: eventoId,
    categoria: "logistica",
    nombre: "",
    cantidad: 1,
    costo_unitario: 0,
    proveedor: "Operador",
    disponible: false,
  };
}
