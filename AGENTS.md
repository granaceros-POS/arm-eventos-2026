# AGENTS.md — Guía para agentes de código (Cursor / IA)

Lee **primero** [docs/CONTINUAR_DESDE_AQUI.md](./docs/CONTINUAR_DESDE_AQUI.md) y [DOCUMENTACION.md](./DOCUMENTACION.md).

## Proyecto

Sistema de gestión de eventos **ARM 2026** — operador logístico $1.361B, 34 eventos, 10 etapas, 6 PDFs.

## Reglas

1. **Canónico = Python** (`utils/`, `app.py`, `pages/`). No cambiar fórmulas de costeo sin actualizar `calculos.py` y `web/src/lib/calculos.ts`.
2. **Seed = `utils/seed.py`**. Reflejar cambios en `web/src/lib/seed-events.ts`.
3. **PDFs = `utils/pdf_arm.py`**. La web usa `scripts/pdf_cli.py`; no reimplementar PDF en JS.
4. **PIN edición:** `2026`.
5. **No commitear** `.streamlit/secrets.toml`, `.env.local`, `*.db`.
6. Tras cambios grandes en web: `cd web && rm -rf .next && npm run build`.

## Arranque

```bash
# Streamlit
source venv/bin/activate && streamlit run app.py

# Web
./iniciar-web.sh
```

## Pendiente crítico

Conectar `web/src/lib/store.ts` a Supabase (mismo `schema.sql` que Streamlit).
