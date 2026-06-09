# Pendientes identificados — ARM Eventos 2026

Elementos del análisis estratégico (Excel vs modelo de gestión) que **no se implementaron en esta fase** o requieren trabajo posterior. La web v3 (`arm-eventos-v3`) cubre lo desarrollable en frontend local.

---

## Infraestructura y datos

| ID | Tema | Estado | Notas |
|----|------|--------|-------|
| P-01 | **Supabase unificado** | Pendiente | Streamlit sigue siendo canónico (SQLite/seed Python). La web usa `localStorage`. Falta esquema compartido, auth y sync bidireccional. |
| P-02 | **Paridad Streamlit ↔ Web** | Parcial | Campos v3 (`tipo_gasto`, paquetes, auditoría, triple presupuesto) solo en web. Migrar modelos Python y formularios Streamlit. |
| P-03 | **Upload real de evidencias** | Pendiente | Paso 8 acepta URLs de texto; no hay almacenamiento S3/Drive/Supabase Storage ni validación de archivos. |
| P-04 | **Portal operador externo** | Demo | Rol `operador_externo` es solo lectura filtrada; no hay login, bandeja de cotizaciones ni API para el contratista. |

---

## Negocio y reglas

| ID | Tema | Estado | Notas |
|----|------|--------|-------|
| P-05 | **Funcionamiento vs inversión (bolsa)** | Parcial | `tipo_gasto` y suma de estimados inversión existen; falta UI de bolsa global y reglas de no mezclar rubros en aprobación. |
| P-06 | **Paquetes de eventos (conteo)** | Parcial | `cantidad_planeada/ejecutada` se incrementa al completar paso 7; falta vista agregada de paquetes y validación “N de M” antes de pago. |
| P-07 | **Requerimientos → ítems** | Implementado (web) | Checklist paso 3; falta alinear con matriz Excel ítem por ítem y catálogo oficial del operador. |
| P-08 | **Reglas duras expediente/pago** | Parcial | Paso 10 exige paso 9 + expediente ≥75% (store + UI). Falta bloqueo en Streamlit y alertas automáticas a tesorería. |
| P-09 | **Auditoría institucional** | Parcial | Log en `localStorage` por evento; falta retención, firma, export y trazabilidad en BD central. |

---

## Reportes y dirección

| ID | Tema | Estado | Notas |
|----|------|--------|-------|
| P-10 | **Vista Ejecución (Excel)** | Implementado (web) | `EjecucionBoard` + `PLAN_EJECUCION`; matching línea por prefijo — refinar con IDs de línea explícitos. |
| P-11 | **Seguimiento global + CSV** | Implementado (web) | `/seguimiento` + export CSV. Falta programar envío semanal por correo. |
| P-12 | **Alertas proactivas** | Parcial | Panel en tablero y dirección; sin notificaciones push/email ni integración calendario. |
| P-13 | **Roles y permisos** | Parcial | Selector de rol en sidebar + PIN; sin SSO ni restricción por responsable en todas las rutas. |

---

## PDFs y documentos

| ID | Tema | Estado | Notas |
|----|------|--------|-------|
| P-14 | **PDFs con campos v3** | Pendiente | Generador Python no incluye aún ficha ampliada (perfil, invitados, triple presupuesto en OS). |
| P-15 | **Expediente digital completo** | Parcial | Checklist por etapa en web; sin versionado ni hash de documentos. |

---

## Cómo retomar

1. Definir esquema Supabase (eventos, ítems, etapas, auditoría, archivos).
2. Extender `utils/seed.py` y modelos Streamlit con campos de `web/src/lib/types.ts`.
3. Conectar `POST /api/pdf` con nuevos campos en `utils/pdf_arm.py`.
4. Portal operador: rutas `/operador`, auth y solo pasos 4–5 editables.

**Versión web actual:** `arm-eventos-v3` · rutas nuevas: `/seguimiento`, `/direccion` (ampliada).
