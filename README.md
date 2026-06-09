# Sistema de Gestión de Eventos ARM

Aplicación para la **Agencia Regional de Movilidad (ARM)** — contrato operador logístico 2026 (**$1.361.000.000**), 34 eventos, flujo de 10 etapas y 6 PDFs de auditoría.

---

## Documentación (leer en este orden)

| Documento | Para quién | Contenido |
|-----------|------------|-----------|
| **[DOCUMENTACION.md](./DOCUMENTACION.md)** | Humanos e IA | **Documento maestro**: idea del proyecto, lógica de negocio, arquitectura, archivos, cómo correr, pendientes |
| **[docs/CONTINUAR_DESDE_AQUI.md](./docs/CONTINUAR_DESDE_AQUI.md)** | Otra IA / desarrollador | Punto de retoma rápido: estado actual, reglas, próximo paso |
| **[docs/PROMPT_ORIGINAL.md](./docs/PROMPT_ORIGINAL.md)** | Referencia histórica | Especificación original completa del sistema |

---

## Dos aplicaciones, una lógica

| App | Rol | Arranque | URL |
|-----|-----|----------|-----|
| **Streamlit (Python)** | **Sistema canónico** — BD, PDFs, seed, reportes | `streamlit run app.py` | http://127.0.0.1:8501 |
| **Web (Next.js)** | **Front de operación** — wizard, tablero, bandeja | `./iniciar-web.sh` | http://127.0.0.1:3000 |

**PIN edición (ambas):** `2026`

La web **replica la lógica** de Streamlit (etapas, costeo, seed 34 eventos). Los PDFs se generan con el mismo `utils/pdf_arm.py` vía API Python. **Pendiente:** conectar ambas apps a la misma base Supabase (hoy Streamlit usa SQLite local si no hay secrets; la web usa `localStorage`).

---

## Inicio rápido — Streamlit

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

Primer uso: botón **«Cargar datos iniciales»** → 7 líneas + 34 eventos.

---

## Inicio rápido — Web

```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
./iniciar-web.sh
```

Requiere Node.js 18+ (`brew install node`). Detalle en [web/README.md](./web/README.md).

---

## Estructura del repositorio

```
Proyecto Mai/
├── DOCUMENTACION.md          ← documento maestro
├── docs/
│   ├── CONTINUAR_DESDE_AQUI.md
│   └── PROMPT_ORIGINAL.md
├── app.py                    ← Streamlit: dashboard
├── pages/                    ← Streamlit: 5 pantallas
├── utils/                    ← Python canónico: db, PDF, seed, cálculos
├── schema.sql                ← Supabase (producción)
├── scripts/pdf_cli.py        ← CLI PDF para la web
├── requirements.txt
├── iniciar-web.sh
└── web/                      ← Next.js (UX operativa)
```
