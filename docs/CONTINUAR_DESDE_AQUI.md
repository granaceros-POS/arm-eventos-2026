# CONTINUAR DESDE AQUÍ — Handoff para IA o desarrollador

> **Fecha de corte:** junio 2026  
> **Proyecto:** Sistema de Gestión de Eventos ARM (`Proyecto Mai/`)  
> **Leer primero el contexto completo en:** [../DOCUMENTACION.md](../DOCUMENTACION.md)

---

## Qué es esto en una frase

Sistema para que la **Agencia Regional de Movilidad (ARM)** gestione **34 eventos anuales 2026** bajo un contrato con **operador logístico externo** ($1.361.000.000), con flujo de **10 etapas**, **6 PDFs** de auditoría y control presupuestal por **7 líneas estratégicas**.

---

## Regla de oro para continuar

**Streamlit + `utils/` es la fuente de verdad.**

| Capa | Ubicación | Estado |
|------|-----------|--------|
| Lógica de negocio | `utils/calculos.py`, `utils/db.py`, `utils/seed.py`, `utils/pdf_arm.py` | ✅ Completa |
| UI canónica / auditoría | `app.py` + `pages/` | ✅ Completa |
| UI operativa moderna | `web/` (Next.js) | ✅ Funcional, datos en `localStorage` |
| Base de datos producción | Supabase (`schema.sql`) | ⏳ Configurar secrets |
| Unificación BD web + Streamlit | — | ⏳ **Próximo paso crítico** |

No dupliques reglas de costeo ni nombres de etapas en la web sin alinearlos con `utils/calculos.py` (`ETAPAS_DEF`) y `web/src/lib/constants.ts` (`ETAPAS_NOMBRES`).

---

## Cómo arrancar (verificado)

### Streamlit
```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
source venv/bin/activate   # o crear venv + pip install -r requirements.txt
streamlit run app.py
# → http://127.0.0.1:8501  |  PIN: 2026
```

### Web
```bash
cd "/Users/AndresReyes/Documents/Proyecto Mai"
./iniciar-web.sh
# → http://127.0.0.1:3000  |  PIN: 2026
# Si falla compilación: cd web && rm -rf .next && npm run dev
```

### PDF desde web (requiere Python + ReportLab)
La ruta `POST /api/pdf` ejecuta `scripts/pdf_cli.py` → `utils/pdf_arm.py`.  
Probar: `python3 scripts/pdf_cli.py` con JSON en stdin (ver DOCUMENTACION.md § PDF).

---

## Archivos que NO tocar sin leer contexto

| Archivo | Por qué |
|---------|---------|
| `utils/pdf_arm.py` | 6 PDFs formales; formato auditoría |
| `utils/seed.py` | **34 eventos** oficiales; seed web debe reflejarlo |
| `schema.sql` | Esquema Supabase único |
| `web/src/lib/store.ts` | CRUD + reglas etapas en cliente |
| `web/src/components/StageFlow.tsx` | Wizard 10 pasos (~900 líneas) |

---

## Estado funcional (junio 2026)

### Streamlit ✅
- Dashboard presupuesto (Plotly)
- CRUD eventos, detalle 5 tabs
- Comparativo, documentos, resumen Excel
- Seed 34 eventos + SQLite fallback
- 6 PDFs ReportLab

### Web ✅
- `/` tablero pipeline + presupuesto
- `/direccion` tablero ejecutivo (semáforo, riesgos, calendario 60d)
- `/mi-bandeja` filtros por responsable
- `/eventos/[id]` wizard un paso + expediente 8 ítems
- Seed 34 eventos (`arm-eventos-v2` en localStorage)
- PDFs vía API Python

### Pendiente ⏳
1. **Web → Supabase** (reemplazar `store.ts` / localStorage)
2. **Misma BD** que Streamlit en producción
3. Portal operador (rol externo)
4. Deploy: Streamlit Cloud + Vercel + Supabase

---

## Decisiones ya tomadas (no re-preguntar)

- **Intermediación:** 10% sobre subtotal ítems  
- **IVA:** 19% sobre (subtotal + intermediación)  
- **Código evento:** `ARM-OPE-2026-XXX` secuencial  
- **PIN edición:** `2026`  
- **Etapa 8** puede avanzar con etapa 6 completada (paralelo a 7)  
- **Web no reemplaza Streamlit**; es capa UX; PDFs siguen en Python  

---

## Si el usuario pide «hacerlo como Streamlit»

Significa alinear la web con el modelo Streamlit:

1. Misma tabla de datos (`eventos`, `items`, `etapas`, `cotizaciones`)
2. Mismas reglas en `completarEtapa` / `db.completar_etapa`
3. Mismos 34 eventos desde `utils/seed.py` (no inventar demos)
4. PDFs solo vía `utils/pdf_arm.py`, no reimplementar en JS

---

## Referencias rápidas

- Prompt original: [PROMPT_ORIGINAL.md](./PROMPT_ORIGINAL.md)
- Documento maestro: [../DOCUMENTACION.md](../DOCUMENTACION.md)
- Web: [../web/README.md](../web/README.md)
