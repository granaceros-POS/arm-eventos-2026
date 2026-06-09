# Documentación maestra — Sistema de Gestión de Eventos ARM

> **Proyecto:** `Proyecto Mai/`  
> **Cliente institucional:** Agencia Regional de Movilidad (ARM) — entidad pública colombiana  
> **Contrato:** Operador logístico externo 2026 — **$1.361.000.000** (IVA incluido en la lógica de costeo)  
> **Última actualización:** junio 2026  
> **Handoff rápido para otra IA:** [docs/CONTINUAR_DESDE_AQUI.md](./docs/CONTINUAR_DESDE_AQUI.md)

---

## Índice

1. [Idea del proyecto (contexto completo)](#1-idea-del-proyecto-contexto-completo)
2. [Modelo operativo y flujo de 10 etapas](#2-modelo-operativo-y-flujo-de-10-etapas)
3. [Costeo, presupuesto y líneas estratégicas](#3-costeo-presupuesto-y-líneas-estratégicas)
4. [Expediente documental y PDFs](#4-expediente-documental-y-pdfs)
5. [Datos maestros: 34 eventos y 7 líneas](#5-datos-maestros-34-eventos-y-7-líneas)
6. [Arquitectura técnica](#6-arquitectura-técnica)
7. [Aplicación canónica: Streamlit (Python)](#7-aplicación-canónica-streamlit-python)
8. [Aplicación UX: Web Next.js](#8-aplicación-ux-web-nextjs)
9. [Puente PDF (web → Python)](#9-puente-pdf-web--python)
10. [Base de datos y persistencia](#10-base-de-datos-y-persistencia)
11. [Cómo ejecutar en local](#11-cómo-ejecutar-en-local)
12. [Deploy sugerido](#12-deploy-sugerido)
13. [Cronología de cambios](#13-cronología-de-cambios)
14. [Estado actual vs criterios de aceptación](#14-estado-actual-vs-criterios-de-aceptación)
15. [Pendientes y roadmap](#15-pendientes-y-roadmap)
16. [Decisiones de diseño documentadas](#16-decisiones-de-diseño-documentadas)
17. [Solución de problemas](#17-solución-de-problemas)
18. [Mapa de archivos completo](#18-mapa-de-archivos-completo)
19. [Referencias](#19-referencias)

---

## 1. Idea del proyecto (contexto completo)

### 1.1 Problema que resuelve

La ARM organiza decenas de actividades institucionales al año — foros, mesas técnicas, jornadas de seguridad vial, cultura organizacional, ruedas de prensa, rendición de cuentas, material POP, etc. Muchas de estas actividades requieren **servicios de un operador logístico externo** contratado por **$1.361.000.000** para 2026.

Sin un sistema centralizado, la operación depende de:

- Hojas de cálculo dispersas
- Radicados y actas en carpetas de correo
- Cotizaciones comparadas manualmente
- Riesgo de **sobregiro presupuestal** por línea estratégica
- Dificultad en **auditoría** (Control Interno, Contraloría)

### 1.2 Qué debe hacer el sistema

El sistema es un **centro de control de eventos** que permite:

1. **Planear** cada evento con responsable ARM, fecha, aforo, línea presupuestal
2. **Solicitar** servicios al operador con ítems detallados (sonido, catering, carpas, etc.)
3. **Recibir y comparar** 3 cotizaciones del operador
4. **Aprobar** una orden de servicio con costeo formal (subtotal + intermediación 10% + IVA 19%)
5. **Ejecutar** el evento registrando asistencia y cumplimiento
6. **Documentar** con 6 PDFs institucionales + radicado + soporte de pago
7. **Controlar presupuesto** en tiempo real por línea y a nivel contrato
8. **Auditar** trazabilidad: quién avanzó cada etapa y cuándo

### 1.3 Actores

| Actor | Rol en el sistema |
|-------|-------------------|
| **Responsable ARM** | Crea solicitud, define ítems, da seguimiento hasta pago |
| **Coordinación / Dirección** | Ve tablero ejecutivo, semáforo presupuestal, riesgos |
| **Operador logístico** | (Futuro) Recibe solicitud, entrega 3 cotizaciones — hoy simulado en app |
| **Control Interno / auditoría** | Exige PDFs, radicado, acta recibo antes de pago |

### 1.4 Principio rector del repositorio

> **Streamlit + `utils/` es el sistema canónico** definido en el prompt original.  
> **La web Next.js** es una capa de experiencia de usuario (wizard, tableros, bandeja) que **debe converger** a la misma base de datos y reglas, no reemplazar la lógica Python.

Se eliminó código web huérfano que no seguía este modelo (p. ej. stub `supabase.ts` sin integración real). La documentación obsoleta que describía «5 eventos demo» o «PDFs placeholder» fue reemplazada por este documento.

---

## 2. Modelo operativo y flujo de 10 etapas

### 2.1 Estados del evento

El estado del evento se **deriva automáticamente** del número de etapas completadas:

| Etapas completadas | Estado |
|--------------------|--------|
| 0–1 | `borrador` |
| 2 | `solicitado` |
| 3–4 | `en_cotizacion` |
| 5–6 | `aprobado` |
| 7 | `en_ejecucion` |
| 8–9 | `ejecutado` |
| 10 | `pagado` |

Implementado en: `utils/db.py` (Streamlit) y `web/src/lib/store.ts` (`completarEtapa`).

### 2.2 Las 10 etapas

Definición canónica: `utils/calculos.py` → `ETAPAS_DEF`  
Espejo web: `web/src/lib/constants.ts` → `ETAPAS_NOMBRES`, `ETAPAS_ACCION`

| N° | Nombre | Acción del usuario | PDF |
|----|--------|-------------------|-----|
| 1 | Solicitud de evento | Confirmar datos del evento | Formato de Solicitud |
| 2 | Radicado interno | Registrar número y fecha radicado | — |
| 3 | Solicitud al operador | Definir ítems/servicios | Acta de Solicitud al Operador |
| 4 | Recepción de cotizaciones | Marcar 3 cotizaciones recibidas | — |
| 5 | Comparativo de cotizaciones | Elegir recomendada + justificación | Cuadro Comparativo |
| 6 | Aprobación / Orden de servicio | Emitir OS con desglose financiero | Orden de Servicio |
| 7 | Ejecución del evento | Asistentes, novedades, servicios prestados | Acta de Ejecución |
| 8 | Carga de evidencias | Links/descripción de soportes | — |
| 9 | Acta de recibo y aprobación | Verificar cumplimiento por ítem | Acta de Recibo |
| 10 | Registro de pago | Referencia, valor, fecha | — |

### 2.3 Reglas especiales

- **Secuencial estricto:** no se completa etapa N sin N−1 (excepto regla 8).
- **Etapa 8 en paralelo:** puede avanzarse si etapa **6** está completada (evidencias mientras ejecuta).
- **PIN de edición:** `2026` — sin PIN, solo lectura.
- **Código de evento:** `ARM-OPE-2026-XXX` (secuencial).

### 2.4 Diferencia UX Streamlit vs Web

| Streamlit | Web |
|-----------|-----|
| Detalle en **5 tabs** (info, ítems, flujo, cotizaciones, docs) | **Wizard**: un paso activo + expediente |
| Ítems en tab separado | Ítems integrados en **paso 3** |
| 6 páginas Streamlit | Rutas: `/`, `/direccion`, `/mi-bandeja`, `/eventos`, `/nuevo` |

La lógica subyacente es la misma; cambia la presentación.

---

## 3. Costeo, presupuesto y líneas estratégicas

### 3.1 Fórmula obligatoria (orden exacto)

```
1. subtotal_items    = Σ (cantidad × costo_unitario)
2. intermediacion    = subtotal × 10%
3. base_iva          = subtotal + intermediacion
4. iva               = base × 19%
5. total             = base + iva   ← consume presupuesto
```

**Ejemplo verificación:** ítems $6.810.000 → intermediación $681.000 → base $7.491.000 → IVA $1.423.290 → **total $8.914.290**

Implementación:
- Python: `utils/calculos.py` → `calcular_costo_evento()`
- Web: `web/src/lib/calculos.ts` → `calcularCostoEvento()`

### 3.2 Presupuesto del contrato

| Concepto | Valor |
|----------|-------|
| Presupuesto total contrato | $1.361.000.000 |
| Intermediación default | 10% |
| IVA default | 19% |

Parámetros editables en tabla `parametros` (una fila).

### 3.3 Siete líneas estratégicas

| # | Línea | Presupuesto asignado |
|---|-------|---------------------|
| 1 | Posicionamiento institucional | $606.000.000 |
| 2 | Cultura organizacional | $334.400.000 |
| 3 | Divulgación y sector | $85.000.000 |
| 4 | Relacionamiento con medios | $27.000.000 |
| 5 | Eventos emblemáticos | $50.000.000 |
| 6 | Impresión y POP | $30.000.000 |
| 7 | Bolsa flexible (contingencias) | $200.000.000 |

Cada evento pertenece a **una línea** (`linea_id`). El dashboard muestra **comprometido vs asignado** por línea con semáforo (verde &lt;80%, amarillo 80–95%, rojo &gt;95%).

Fuente seed: `utils/seed.py` → `LINEAS_INICIALES`

---

## 4. Expediente documental y PDFs

### 4.1 Los 6 PDFs formales (ReportLab)

Generados en `utils/pdf_arm.py`:

| Etapa | Documento | Función Python |
|-------|-----------|----------------|
| 1 | Formato de Solicitud de Evento | `pdf_solicitud_evento` |
| 3 | Acta de Solicitud al Operador | `pdf_solicitud_operador` |
| 5 | Cuadro Comparativo | `pdf_comparativo` |
| 6 | Orden de Servicio | `pdf_orden_servicio` |
| 7 | Acta de Ejecución | `pdf_acta_ejecucion` |
| 9 | Acta de Recibo | `pdf_acta_recibo` |

Entrada unificada: `generar_documento(num_etapa, evento, items, cotizaciones, params, extra)`

Extra: `pdf_brief_items()` — brief de ítems (tab Ítems Streamlit).

### 4.2 Expediente completo (8 requisitos)

Definido en `web/src/lib/expediente.ts` (concepto aplicable también en Streamlit):

1. PDF Solicitud (etapa 1)
2. Radicado interno (campos `numero_radicado`, `fecha_radicado`)
3. PDF Solicitud operador (etapa 3)
4. PDF Comparativo (etapa 5)
5. PDF Orden de servicio (etapa 6)
6. PDF Acta ejecución (etapa 7)
7. PDF Acta recibo (etapa 9)
8. Soporte de pago (`referencia_pago`, `fecha_pago`, `valor_pagado`)

**Nota auditoría (etapa 9):** el acta de recibo es requisito indispensable para el proceso de pago.

---

## 5. Datos maestros: 34 eventos y 7 líneas

### 5.1 Fuente canónica

**`utils/seed.py`** — lista `EVENTOS_INICIALES` (34 eventos reales ARM 2026) y `LINEAS_INICIALES`.

Carga inicial Streamlit: botón en dashboard → `inicializar_datos()` (solo si `lineas` está vacía).

### 5.2 Espejo en web

**`web/src/lib/seed-events.ts`** — port TypeScript del mismo catálogo.  
Storage navegador: clave **`arm-eventos-v2`** (reemplazó `arm-eventos-v1` de 5 eventos demo).

**Regla de mantenimiento:** cualquier cambio al catálogo → editar `seed.py` primero, luego `seed-events.ts`.

### 5.3 Eventos con progreso demo en web

Algunos eventos en `seed-events.ts` incluyen `pasosCompletados` para demostrar estados variados (borrador, en cotización, en ejecución, etc.). Streamlit carga todos en `borrador` salvo lo que el usuario avance manualmente.

### 5.4 Ítems precargados

Evento **«Lanzamiento Liga de la Seguridad Vial Regional»** incluye ítems de ejemplo (`ITEMS_LANZAMIENTO_LIGA` en ambos seeds): micrófonos, pantalla LED, streaming, MC, etc.

---

## 6. Arquitectura técnica

```
┌─────────────────────────────────────────────────────────────────┐
│                        USUARIOS ARM                              │
└───────────────┬─────────────────────────────┬───────────────────┘
                │                             │
                ▼                             ▼
┌───────────────────────────┐   ┌───────────────────────────────┐
│   Streamlit (canónico)    │   │   Next.js Web (UX operativa)   │
│   app.py + pages/         │   │   web/src/                     │
│   :8501                   │   │   :3000                        │
└─────────────┬─────────────┘   └───────────────┬───────────────┘
              │                                  │
              │         ┌────────────────────────┤
              │         │  POST /api/pdf         │
              │         ▼                        │
              │   scripts/pdf_cli.py             │
              │         │                        │
              └─────────┼────────────────────────┘
                        ▼
              ┌─────────────────────┐
              │   utils/ (Python)    │
              │   calculos.py        │
              │   pdf_arm.py         │
              │   seed.py            │
              │   db.py              │
              └──────────┬───────────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
   eventos_arm.db   Supabase PG    localStorage
   (SQLite local)   (producción)   (web dev)
```

### Stack tecnológico

| Componente | Tecnología | Versión / notas |
|------------|------------|-----------------|
| UI canónica | Streamlit | ≥1.32 |
| UI operativa | Next.js 15, React 19, Tailwind | TypeScript |
| BD producción | Supabase (PostgreSQL) | `schema.sql` |
| BD local dev | SQLite | `eventos_arm.db` (generado) |
| BD web temporal | localStorage | `arm-eventos-v2` |
| PDFs | ReportLab | Python puro |
| Gráficos Streamlit | Plotly | Dashboard + resumen |
| Excel export | openpyxl | Página Resumen |
| PIN / modo lectura | Session state / Context | PIN `2026` |

---

## 7. Aplicación canónica: Streamlit (Python)

### 7.1 Pantallas

| Archivo | Función |
|---------|---------|
| `app.py` | Dashboard: KPIs presupuesto, barras por línea, gráfico Plotly, botón seed |
| `pages/1_Eventos.py` | Lista, filtros, CRUD, navegación a detalle |
| `pages/2_Detalle_Evento.py` | 5 tabs: info, ítems, flujo 10 etapas, cotizaciones, documentos PDF |
| `pages/3_Comparativo.py` | Cuadro comparativo global + export PDF |
| `pages/4_Documentos.py` | Centro descarga PDFs por evento |
| `pages/5_Resumen.py` | Dona estados, timeline Gantt 2026, export Excel |

### 7.2 Capa de datos — `utils/db.py`

- **Supabase** si existe `.streamlit/secrets.toml` con `[supabase] url` y `key`
- **Fallback SQLite** → `eventos_arm.db` en raíz del proyecto
- CRUD completo: lineas, eventos, items, cotizaciones, etapas, evidencias, auditoría
- Sidebar: PIN, indicador backend (Supabase / SQLite)

Secrets ejemplo: `.streamlit/secrets.toml.example`

### 7.3 Configuración Streamlit

`.streamlit/config.toml`:
- `address = "127.0.0.1"`, `port = 8501`
- Tema institucional

**Importante:** URLs «Network» y «External» que muestra Streamlit **no funcionan** en desarrollo local normal. Usar **http://127.0.0.1:8501**.

---

## 8. Aplicación UX: Web Next.js

### 8.1 Rutas

| Ruta | Componente principal | Descripción |
|------|---------------------|-------------|
| `/` | `page.tsx`, `PipelineBoard` | Tablero operativo |
| `/direccion` | `direccion/page.tsx` | Tablero ejecutivo jefatura |
| `/mi-bandeja` | `mi-bandeja/page.tsx` | Pendientes por responsable |
| `/eventos` | `eventos/page.tsx` | Lista 34 eventos |
| `/eventos/[id]` | `StageFlow`, `ExpedientePanel` | Wizard + expediente |
| `/nuevo` | `nuevo/page.tsx` | Alta de evento |

### 8.2 Componentes clave

| Archivo | Responsabilidad |
|---------|-----------------|
| `StageFlow.tsx` | Wizard: un paso activo, formularios por etapa, plantillas ítems paso 3, PDFs |
| `ExpedientePanel.tsx` | Checklist 8 documentos + descarga PDF |
| `PipelineBoard.tsx` | Kanban por estado |
| `BudgetBar.tsx` | Barra comprometido / total |
| `AppShell.tsx` | Layout + nav + PIN |

### 8.3 Estado global web

| Archivo | Función |
|---------|---------|
| `hooks/useAppData.tsx` | Context React — carga/guarda `AppData` |
| `hooks/useEditMode.tsx` | PIN 2026 en sessionStorage |
| `hooks/useResponsable.tsx` | Filtro bandeja |
| `lib/store.ts` | CRUD, `completarEtapa`, `puedeCompletarEtapa`, seed |

### 8.4 Métricas ejecutivas

`lib/metrics.ts`: semáforo contrato, presupuesto por línea, riesgos 14 días, calendario 60 días, pendientes por responsable.

---

## 9. Puente PDF (web → Python)

### Flujo

1. Usuario pulsa 📄 en web (`StageFlow` o `ExpedientePanel`)
2. `web/src/lib/pdf-client.ts` → `POST /api/pdf` con JSON
3. `web/src/app/api/pdf/route.ts` ejecuta subprocess:
   - Script: `scripts/pdf_cli.py`
   - CWD: raíz del proyecto (padre de `web/`)
   - Python: `python3` o `$PYTHON_PATH`
4. `pdf_cli.py` importa `utils.pdf_arm.generar_documento`
5. Respuesta: PDF binario con `Content-Disposition`

### Probar CLI manualmente

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
echo '{"etapa":1,"evento":{"codigo":"ARM-OPE-2026-001","nombre":"Test"},"items":[],"cotizaciones":[],"parametros":{"pct_intermediacion":10,"pct_iva":19},"extra":""}' \
  | python3 scripts/pdf_cli.py | head -c 100
```

Debe retornar JSON con `filename` y `pdf_b64`.

---

## 10. Base de datos y persistencia

### 10.1 Esquema Supabase

Archivo: **`schema.sql`** (ejecutar completo en SQL Editor Supabase)

Tablas principales:
- `parametros`, `lineas`, `eventos`, `items`, `cotizaciones`, `cotizacion_items`
- `etapas`, `evidencias`, `auditoria`

Secuencia: `evento_seq` para códigos ARM-OPE-2026-XXX

### 10.2 Modos de persistencia actuales

| App | Entorno | Almacenamiento |
|-----|---------|----------------|
| Streamlit | Sin secrets | SQLite `eventos_arm.db` |
| Streamlit | Con secrets.toml | Supabase |
| Web | Desarrollo | localStorage `arm-eventos-v2` |
| Web | Producción (pendiente) | Supabase vía `.env.local` |

### 10.3 Unificación pendiente

La web **debe** dejar de usar localStorage y leer/escribir las mismas tablas que Streamlit. Archivo preparatorio eliminado: `web/src/lib/supabase.ts` (stub sin uso — se reimplementará conectado a `store.ts`).

Plantilla env web: `web/.env.local.example`

---

## 11. Cómo ejecutar en local

### 11.1 Streamlit (recomendado para PDFs y seed oficial)

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

→ http://127.0.0.1:8501 | PIN: **2026**

### 11.2 Web

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
./iniciar-web.sh
```

→ http://127.0.0.1:3000 | PIN: **2026**

Requisito: Node.js 18+ (`brew install node`)

### 11.3 Ambas a la vez

Terminal 1: Streamlit `:8501`  
Terminal 2: Web `:3000`  

Comparten `utils/pdf_arm.py` pero **no comparten base de datos** hasta conectar Supabase.

---

## 12. Deploy sugerido

| Componente | Plataforma | Notas |
|------------|------------|-------|
| Streamlit | Streamlit Community Cloud | Conectar GitHub + secrets Supabase |
| Web | Vercel | Root: `web/`, env Supabase |
| Base de datos | Supabase free tier | Ejecutar `schema.sql`; pausa tras 7 días inactividad |
| PDFs web en prod | Mismo servidor o serverless Python | Vercel solo Node — considerar Railway/Render para API PDF o subprocess en entorno con Python |

---

## 13. Cronología de cambios

| Fase | Qué pasó |
|------|----------|
| **A** | Prototipo monolítico SQLite (`eventos.db`) — **reemplazado** |
| **B** | Streamlit completo según prompt: 5 páginas, utils, 34 eventos, 6 PDFs |
| **C** | Feedback UX: Streamlit «parecía Excel» → decisión capa web |
| **D** | Next.js: pipeline, flujo por pasos, localStorage demo 5 eventos |
| **E** | Fixes: Node/npm, `useAppData` Context, build `.next` |
| **F** | `StageFlow` accionable (no solo «Completar») |
| **G** | Paquete UX junio 2026: wizard, `/direccion`, `/mi-bandeja`, expediente, seed 34, PDF API, plantillas ítems |
| **H** | Limpieza + documentación maestro (este archivo) |

---

## 14. Estado actual vs criterios de aceptación

| # | Criterio | Streamlit | Web |
|---|----------|-----------|-----|
| 1 | Dashboard 7 líneas | ✅ | ✅ |
| 2 | Código ARM-OPE-2026-XXX | ✅ | ✅ |
| 3 | Costeo intermediación + IVA | ✅ | ✅ |
| 4 | 10 etapas secuenciales | ✅ | ✅ (wizard) |
| 5 | 6 PDFs | ✅ | ✅ vía API Python |
| 6 | Comparativo 3 cotizaciones | ✅ | ✅ pasos 4–5 |
| 7 | Presupuesto tiempo real | ✅ | ✅ |
| 8 | PIN bloquea escritura | ✅ | ✅ |
| 9 | 34 eventos seed | ✅ | ✅ (`arm-eventos-v2`) |
| 10 | Tablero ejecutivo / bandeja | Parcial (resumen) | ✅ `/direccion`, `/mi-bandeja` |
| 11 | BD compartida producción | ✅ Supabase | ⏳ localStorage |

---

## 15. Pendientes y roadmap

### Prioridad alta
1. **Conectar web a Supabase** — reemplazar `store.ts` / localStorage
2. **Validar PDF API en deploy** (Python disponible en hosting)
3. **Sincronizar seed** automáticamente o single source (JSON exportado desde Python)

### Prioridad media
4. Portal operador (rol externo, subir cotizaciones)
5. Subida real de evidencias (Storage Supabase) en paso 8
6. Notificaciones / recordatorios eventos próximos

### Prioridad baja
7. PWA offline web
8. Integración correo institucional

---

## 16. Decisiones de diseño documentadas

| Decisión | Motivo |
|----------|--------|
| SQLite fallback sin Supabase | Desarrollo local sin cuenta cloud |
| Web separada de Streamlit | UX operativa moderna sin reescribir PDFs |
| localStorage temporal en web | Prototipo rápido antes de Supabase |
| `seed-events.ts` espejo de `seed.py` | TypeScript no importa Python directamente |
| PDF vía subprocess, no port JS | ReportLab ya probado; auditoría exige mismos formatos |
| Etapa 8 paralela a 7 | Requisito prompt original |
| PIN 2026 | Especificado en prompt |
| Eliminar `web/src/lib/supabase.ts` stub | No integrado; evitar falsa sensación de BD conectada |

---

## 17. Solución de problemas

| Síntoma | Causa | Solución |
|---------|-------|----------|
| Streamlit URL externa no abre | Normal en local | Usar `127.0.0.1:8501` |
| Web no arranca | Sin Node | `brew install node` |
| Error `getServerSnapshot` | Caché / hook antiguo | `rm -rf web/.next` |
| PDF web falla | Sin Python/ReportLab | `pip install -r requirements.txt` |
| Solo 5 eventos en web | localStorage v1 antiguo | Borrar `arm-eventos-v1` en DevTools; recargar (carga v2) |
| Build TypeScript | Import roto | `cd web && npm run build` |

---

## 18. Mapa de archivos completo

```
Proyecto Mai/
├── DOCUMENTACION.md              ← ESTE ARCHIVO
├── README.md                     ← índice rápido
├── docs/
│   ├── CONTINUAR_DESDE_AQUI.md   ← handoff IA
│   └── PROMPT_ORIGINAL.md        ← especificación original
├── app.py
├── pages/
│   ├── 1_Eventos.py
│   ├── 2_Detalle_Evento.py
│   ├── 3_Comparativo.py
│   ├── 4_Documentos.py
│   └── 5_Resumen.py
├── utils/
│   ├── db.py                     ← CANÓNICO: persistencia
│   ├── calculos.py               ← CANÓNICO: costeo + ETAPAS_DEF
│   ├── pdf_arm.py                ← CANÓNICO: 6 PDFs
│   └── seed.py                   ← CANÓNICO: 34 eventos
├── scripts/
│   └── pdf_cli.py                ← CLI PDF para web
├── schema.sql
├── requirements.txt
├── .streamlit/
│   ├── config.toml
│   └── secrets.toml.example
├── .gitignore
├── iniciar-web.sh
├── eventos_arm.db                ← generado (SQLite, gitignored)
└── web/
    ├── README.md
    ├── package.json
    ├── .env.local.example
    └── src/
        ├── app/                  ← rutas Next.js
        ├── components/           ← UI
        ├── hooks/                ← estado React
        └── lib/                  ← lógica espejo + store
```

---

## 19. Referencias

- Especificación original: [docs/PROMPT_ORIGINAL.md](./docs/PROMPT_ORIGINAL.md)
- Handoff IA: [docs/CONTINUAR_DESDE_AQUI.md](./docs/CONTINUAR_DESDE_AQUI.md)
- Web: [web/README.md](./web/README.md)
- Contrato código: `ARM-OPE-2026`
- Entidad: Agencia Regional de Movilidad (ARM)

---

*Documento maestro para continuidad del proyecto. Mantener actualizado al cerrar cada fase de desarrollo.*
