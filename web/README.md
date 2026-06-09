# ARM Eventos — Web App (Next.js)

Capa de **operación diaria** del sistema ARM. La lógica de negocio canónica vive en **Python/Streamlit** (`../utils/`). Esta web replica flujo, costeo y seed para UX moderna.

📄 **Documentación completa:** [../DOCUMENTACION.md](../DOCUMENTACION.md)  
📄 **Handoff IA:** [../docs/CONTINUAR_DESDE_AQUI.md](../docs/CONTINUAR_DESDE_AQUI.md)

---

## Arrancar

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
./iniciar-web.sh
```

O manualmente:

```bash
cd web
npm install          # primera vez
npm run dev -- --port 3000
```

**URL:** http://127.0.0.1:3000  
**PIN edición:** `2026` (sidebar)

Si hay error de caché:

```bash
cd web && rm -rf .next && npm run dev
```

---

## Rutas

| Ruta | Función |
|------|---------|
| `/` | Tablero operativo: pipeline, presupuesto, «requiere acción» |
| `/direccion` | Tablero ejecutivo: semáforo contrato, líneas, riesgos, calendario 60d |
| `/mi-bandeja` | Pendientes filtrados por responsable ARM |
| `/eventos` | Lista con búsqueda (34 eventos) |
| `/eventos/[id]` | Wizard paso único + pestaña Expediente |
| `/nuevo` | Crear evento (wizard 2 pasos) |
| `POST /api/pdf` | Genera PDF vía `../scripts/pdf_cli.py` + `../utils/pdf_arm.py` |

---

## Datos

| Modo | Almacenamiento | Clave / archivo |
|------|----------------|-----------------|
| Desarrollo actual | `localStorage` del navegador | `arm-eventos-v2` |
| Producción (pendiente) | Supabase PostgreSQL | `web/.env.local` (ver `.env.local.example`) |

**Seed:** 34 eventos portados de `../utils/seed.py` en `src/lib/seed-events.ts`.  
**Fuente de verdad del seed:** siempre actualizar `utils/seed.py` primero y luego reflejar en `seed-events.ts`.

---

## PDFs

Requiere **Python 3** con ReportLab (`pip install -r ../requirements.txt`).

La web llama `POST /api/pdf` con JSON del evento; el servidor ejecuta `scripts/pdf_cli.py` en la raíz del proyecto.

Variable opcional: `PYTHON_PATH=/ruta/a/python3` si no está en PATH.

---

## Relación con Streamlit

| Aspecto | Streamlit | Web |
|---------|-----------|-----|
| Base de datos | SQLite / Supabase | localStorage (temporal) |
| PDFs | Directo en UI | API → Python |
| Seed 34 eventos | `utils/seed.py` | `seed-events.ts` |
| Flujo 10 etapas | Tab «Flujo» en detalle | `StageFlow.tsx` wizard |
| PIN | Sidebar | Sidebar |

**Próximo paso:** conectar ambas a Supabase con el mismo `schema.sql`.

---

## Estructura `src/`

```
src/
├── app/                    # Rutas Next.js App Router
│   ├── api/pdf/route.ts    # Puente a Python
│   ├── direccion/
│   ├── mi-bandeja/
│   └── eventos/
├── components/
│   ├── StageFlow.tsx       # Wizard 10 pasos
│   ├── ExpedientePanel.tsx
│   ├── PipelineBoard.tsx
│   └── AppShell.tsx
├── lib/
│   ├── store.ts            # CRUD localStorage
│   ├── seed-events.ts      # 34 eventos (espejo de seed.py)
│   ├── calculos.ts         # Espejo de utils/calculos.py
│   ├── expediente.ts
│   └── metrics.ts
└── hooks/
    ├── useAppData.tsx
    ├── useEditMode.tsx
    └── useResponsable.tsx
```

---

## Stack

Next.js 15 · React 19 · TypeScript · Tailwind CSS
