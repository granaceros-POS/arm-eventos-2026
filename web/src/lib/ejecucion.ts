/** Plan de ejecución estratégico (hoja Ejecución del Libro ARM) */

export type FilaEjecucion = {
  linea: string;
  tipo_evento: string;
  nombre_grupo: string;
  ventana: string;
  prioridad: "alta" | "media" | "baja";
  publico_objetivo: string;
  alcance_esperado: string;
  presupuesto_grupo: number;
};

export const PLAN_EJECUCION: FilaEjecucion[] = [
  { linea: "Posicionamiento institucional", tipo_evento: "Evento externo", nombre_grupo: "Congreso / ferias", ventana: "Todo el año", prioridad: "alta", publico_objetivo: "Actores sector", alcance_esperado: "Alto", presupuesto_grupo: 560000000 },
  { linea: "Posicionamiento institucional", tipo_evento: "Evento externo", nombre_grupo: "Desayunos / Alianzas", ventana: "Todo el año", prioridad: "media", publico_objetivo: "Actores sector", alcance_esperado: "Medio", presupuesto_grupo: 16000000 },
  { linea: "Posicionamiento institucional", tipo_evento: "Evento externo", nombre_grupo: "Mesas técnicas", ventana: "Todo el año", prioridad: "media", publico_objetivo: "Actores sector", alcance_esperado: "Medio", presupuesto_grupo: 30000000 },
  { linea: "Cultura organizacional", tipo_evento: "Interno", nombre_grupo: "Bienestar / Efemérides / Capacitaciones", ventana: "Todo el año", prioridad: "media", publico_objetivo: "Servidores", alcance_esperado: "Medio", presupuesto_grupo: 334400000 },
  { linea: "Divulgación y sector", tipo_evento: "Territorial", nombre_grupo: "Socializaciones / Punto Seguro / Día Transportador", ventana: "Jul – Oct", prioridad: "alta", publico_objetivo: "Ciudadanía / Transportadores", alcance_esperado: "Alto", presupuesto_grupo: 85000000 },
  { linea: "Relacionamiento con medios", tipo_evento: "Estratégico", nombre_grupo: "Desayunos", ventana: "Jun – Dic", prioridad: "media", publico_objetivo: "Entidades", alcance_esperado: "Medio", presupuesto_grupo: 15000000 },
  { linea: "Relacionamiento con medios", tipo_evento: "Estratégico", nombre_grupo: "Ruedas de prensa", ventana: "Todo el año", prioridad: "alta", publico_objetivo: "Ciudadanía", alcance_esperado: "Alto", presupuesto_grupo: 12000000 },
  { linea: "Eventos emblemáticos", tipo_evento: "Institucional", nombre_grupo: "Rendición de cuentas", ventana: "Dic", prioridad: "alta", publico_objetivo: "Todos", alcance_esperado: "Alto", presupuesto_grupo: 50000000 },
  { linea: "Impresión y POP", tipo_evento: "Institucional", nombre_grupo: "Indumentaria / POP", ventana: "Todo el año", prioridad: "media", publico_objetivo: "Servidores", alcance_esperado: "Medio", presupuesto_grupo: 30000000 },
  { linea: "Bolsa flexible (contingencias)", tipo_evento: "Contingencias", nombre_grupo: "No previstos", ventana: "Todo el año", prioridad: "alta", publico_objetivo: "Variable", alcance_esperado: "Variable", presupuesto_grupo: 200000000 },
];

export function inferirMetadataEjecucion(lineaNombre: string, nombreEvento: string): Partial<{
  publico_objetivo: string;
  alcance_esperado: string;
  ventana_temporal: string;
  tipo_actividad: string;
}> {
  const n = nombreEvento.toLowerCase();
  const fila = PLAN_EJECUCION.find((p) => lineaNombre.includes(p.linea.split(" ")[0]) || p.linea === lineaNombre);
  if (n.includes("rueda de prensa")) {
    return { publico_objetivo: "Medios / Ciudadanía", alcance_esperado: "Alto", ventana_temporal: "Todo el año", tipo_actividad: "rueda_prensa" };
  }
  if (n.includes("foro") || n.includes("rendición")) {
    return { publico_objetivo: "Actores sector", alcance_esperado: "Alto", ventana_temporal: "Q3–Q4", tipo_actividad: "evento_masivo" };
  }
  if (n.includes("mesa") || n.includes("mesas")) {
    return { publico_objetivo: "Actores sector", alcance_esperado: "Medio", ventana_temporal: "Todo el año", tipo_actividad: "mesa_tecnica" };
  }
  if (lineaNombre.includes("Cultura") || n.includes("día del") || n.includes("novenas") || n.includes("halloween")) {
    return { publico_objetivo: "Servidores ARM", alcance_esperado: "Medio", ventana_temporal: "Todo el año", tipo_actividad: "interno" };
  }
  if (lineaNombre.includes("Divulgación") || n.includes("punto seguro") || n.includes("transportador")) {
    return { publico_objetivo: "Ciudadanía", alcance_esperado: "Alto", ventana_temporal: "Jul – Oct", tipo_actividad: "jornada_territorial" };
  }
  if (fila) {
    return {
      publico_objetivo: fila.publico_objetivo,
      alcance_esperado: fila.alcance_esperado,
      ventana_temporal: fila.ventana,
    };
  }
  return { publico_objetivo: "Por definir", alcance_esperado: "Medio", ventana_temporal: "2026" };
}
