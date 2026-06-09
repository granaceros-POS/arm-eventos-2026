/** Plantillas de los 34 eventos ARM 2026 (portado de utils/seed.py) */

export type EventoTemplate = {
  nombre: string;
  linea: string;
  area?: string;
  responsable_arm?: string;
  fecha_evento?: string;
  hora_inicio?: string;
  hora_fin?: string;
  municipio?: string;
  aforo_estimado?: number;
  presupuesto_estimado?: number;
  prioridad: "alta" | "media" | "baja";
  descripcion?: string;
  objetivo?: string;
  tipo_actividad?: string;
  /** Pasos completados 0–10 para demo inicial */
  pasosCompletados?: number;
};

export const LINEAS_SEED = [
  { nombre: "Posicionamiento institucional", presupuesto_asignado: 606000000, color_hex: "#1a56db", icono: "🏛️", orden: 1 },
  { nombre: "Cultura organizacional", presupuesto_asignado: 334400000, color_hex: "#057a55", icono: "🤝", orden: 2 },
  { nombre: "Divulgación y sector", presupuesto_asignado: 85000000, color_hex: "#ff5a1f", icono: "📣", orden: 3 },
  { nombre: "Relacionamiento con medios", presupuesto_asignado: 27000000, color_hex: "#7e3af2", icono: "📰", orden: 4 },
  { nombre: "Eventos emblemáticos", presupuesto_asignado: 50000000, color_hex: "#c81e1e", icono: "⭐", orden: 5 },
  { nombre: "Impresión y POP", presupuesto_asignado: 30000000, color_hex: "#c27803", icono: "🖨️", orden: 6 },
  { nombre: "Bolsa flexible (contingencias)", presupuesto_asignado: 200000000, color_hex: "#374151", icono: "🔄", orden: 7 },
];

export const EVENTOS_TEMPLATES: EventoTemplate[] = [
  { nombre: "Foro ARM 'Movilidad Regional: Integrando caminos e impulsando el desarrollo'", linea: "Posicionamiento institucional", area: "DPPMR + Alianzas + OAC", responsable_arm: "Laura Salazar", fecha_evento: "2026-10-08", hora_inicio: "08:00", hora_fin: "17:00", municipio: "Por definir", aforo_estimado: 100, presupuesto_estimado: 500000000, prioridad: "alta", descripcion: "Foro anual de alto nivel.", pasosCompletados: 1 },
  { nombre: "Participación en seminarios externos (Latam Mobility Medellín, Semana Movilidad Sostenible Nación)", linea: "Posicionamiento institucional", area: "DPPMR + Alianzas + OAC", responsable_arm: "Por definir", presupuesto_estimado: 60000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Talento ARM — 2 eventos presenciales intercambio de experiencias", linea: "Posicionamiento institucional", area: "DPPMR + Alianzas + OAC", aforo_estimado: 20, presupuesto_estimado: 2000000, prioridad: "baja", pasosCompletados: 0 },
  { nombre: "3–5 Mesas técnicas — Carga y Logística", linea: "Posicionamiento institucional", area: "DPPMR", responsable_arm: "Ana Gabriela Rosero", aforo_estimado: 20, presupuesto_estimado: 8000000, prioridad: "media", pasosCompletados: 2 },
  { nombre: "3–5 Mesas técnicas — Infraestructura (accesos y salidas)", linea: "Posicionamiento institucional", area: "DPPMR", responsable_arm: "Iván Cano / Javier Aguillón", fecha_evento: "2026-07-01", municipio: "Hotel o Compensar", aforo_estimado: 20, presupuesto_estimado: 8000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "10 eventos Dirección General (desayunos estratégicos + 2 desayunos periodistas)", linea: "Posicionamiento institucional", area: "Dirección General", responsable_arm: "Dirección General / Mailyn Castro", presupuesto_estimado: 10000000, prioridad: "alta", pasosCompletados: 0 },
  { nombre: "Desayunos Estrategia Relacionamiento con Congresistas electos (3)", linea: "Posicionamiento institucional", area: "Dirección General / Oficina Participación", responsable_arm: "Juan David Villamarín", fecha_evento: "2026-07-01", presupuesto_estimado: 4000000, prioridad: "alta", pasosCompletados: 0 },
  { nombre: "4 Mesas de planeación estratégica institucional", linea: "Posicionamiento institucional", area: "Planeación Institucional", responsable_arm: "Julieth Rojas", presupuesto_estimado: 0, prioridad: "alta", pasosCompletados: 0 },
  { nombre: "Actividades de Participación Ciudadana", linea: "Posicionamiento institucional", area: "Dirección General / Oficina Participación", responsable_arm: "Juan David Villamarín", presupuesto_estimado: 6000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Día del Servidor Público", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-06-27", prioridad: "media", pasosCompletados: 7 },
  { nombre: "Semana de SGSST — Seguridad y Salud en el Trabajo", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-04-28", municipio: "Instalaciones ARM", prioridad: "media", pasosCompletados: 3 },
  { nombre: "Día de la Familia ARM", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-09-25", prioridad: "media", pasosCompletados: 0 },
  { nombre: "Halloween ARM — Día del Niño", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-10-30", municipio: "Instalaciones ARM", prioridad: "baja", pasosCompletados: 0 },
  { nombre: "Cierre de Gestión ARM", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-12-04", prioridad: "alta", pasosCompletados: 0 },
  { nombre: "Vacaciones Recreativas", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-12-07", descripcion: "7 al 11 de diciembre.", prioridad: "media", pasosCompletados: 0 },
  { nombre: "Novenas ARM", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", municipio: "Instalaciones ARM", descripcion: "Comida. Del 16 al 18 y del 21 al 24 de diciembre.", prioridad: "media", pasosCompletados: 0 },
  { nombre: "Cumpleaños ARM", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", fecha_evento: "2026-08-14", prioridad: "media", pasosCompletados: 0 },
  { nombre: "Regalos niños menores de 13 años — Navidad", linea: "Cultura organizacional", area: "Dirección Corporativa / Talento Humano", responsable_arm: "Diana Albarracín", prioridad: "media", pasosCompletados: 0 },
  { nombre: "3 Mesas de capacitación general ARM", linea: "Cultura organizacional", area: "Dirección Corporativa", responsable_arm: "Diana Albarracín", prioridad: "media", pasosCompletados: 0 },
  { nombre: "14 Puntos Seguro Regional Autosur", linea: "Divulgación y sector", area: "DOM", responsable_arm: "David Miller / Felipe Restrepo", municipio: "Varias locaciones — Autopista Sur", aforo_estimado: 30, presupuesto_estimado: 35000000, prioridad: "alta", pasosCompletados: 4 },
  { nombre: "Autoridad de transporte — 9 mesas técnicas con transportadores", linea: "Divulgación y sector", area: "DOM", responsable_arm: "Angie Rincón", presupuesto_estimado: 10800000, prioridad: "alta", pasosCompletados: 0 },
  { nombre: "Autoridad de transporte — Día del Transportador (Virgen del Carmen)", linea: "Divulgación y sector", area: "DOM + OAC", responsable_arm: "María Angélica Bejarano", fecha_evento: "2026-07-16", municipio: "Soacha", presupuesto_estimado: 20000000, prioridad: "alta", pasosCompletados: 6 },
  { nombre: "Día Mundial de la Bicicleta", linea: "Divulgación y sector", area: "DPPMR", responsable_arm: "Laura Salazar", fecha_evento: "2026-06-03", presupuesto_estimado: 2000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Semana de la Bici Bogotá (septiembre)", linea: "Divulgación y sector", area: "DPPMR", presupuesto_estimado: 2000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Semana de la Seguridad Vial (octubre)", linea: "Divulgación y sector", area: "DPPMR", presupuesto_estimado: 2000000, prioridad: "alta", pasosCompletados: 0 },
  { nombre: "Día del Peatón Bogotá", linea: "Divulgación y sector", area: "DPPMR", fecha_evento: "2026-11-25", presupuesto_estimado: 2000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Día Mundial sin Carro", linea: "Divulgación y sector", area: "DPPMR", fecha_evento: "2026-09-22", presupuesto_estimado: 1000000, prioridad: "media", pasosCompletados: 0 },
  { nombre: "Lanzamiento Liga de la Seguridad Vial Regional", linea: "Divulgación y sector", area: "DOM", responsable_arm: "Mailyn Castro / Felipe Restrepo", fecha_evento: "2026-04-30", hora_inicio: "07:00", presupuesto_estimado: 5000000, prioridad: "alta", descripcion: "Presentación oficial de los personajes de la Liga.", pasosCompletados: 4 },
  { nombre: "Rueda de prensa Plan Éxodo-Retorno — Junio/Julio", linea: "Relacionamiento con medios", area: "DOM y OAC", responsable_arm: "Mailyn Castro / Felipe Restrepo", presupuesto_estimado: 2500000, prioridad: "alta", tipo_actividad: "rueda_prensa", pasosCompletados: 2 },
  { nombre: "Rueda de prensa Plan Éxodo — Semana de receso octubre", linea: "Relacionamiento con medios", area: "DOM y OAC", responsable_arm: "Mailyn Castro / Felipe Restrepo", presupuesto_estimado: 2500000, prioridad: "alta", tipo_actividad: "rueda_prensa", pasosCompletados: 0 },
  { nombre: "Rueda de prensa Plan Éxodo — Diciembre", linea: "Relacionamiento con medios", area: "DOM y OAC", responsable_arm: "Mailyn Castro / Felipe Restrepo", presupuesto_estimado: 2500000, prioridad: "alta", tipo_actividad: "rueda_prensa", pasosCompletados: 0 },
  { nombre: "Rendición de Cuentas ARM", linea: "Eventos emblemáticos", area: "Dirección General / Oficina Participación y Planeación", responsable_arm: "Julieth Rojas / Juan David Villamarín", fecha_evento: "2026-11-01", municipio: "Soacha", aforo_estimado: 100, presupuesto_estimado: 50000000, prioridad: "alta", pasosCompletados: 6 },
  { nombre: "POP Funcionamiento — Dirección Corporativa", linea: "Impresión y POP", area: "Dirección Corporativa", prioridad: "baja", tipo_actividad: "material_pop", pasosCompletados: 0 },
  { nombre: "POP Inversión — Pendones, pasacalles, backings", linea: "Impresión y POP", area: "DPPMR / DOM", presupuesto_estimado: 15000000, prioridad: "media", tipo_actividad: "material_pop", pasosCompletados: 0 },
];

export const ITEMS_LANZAMIENTO_LIGA = [
  { categoria: "logistica", nombre: "Micrófonos", cantidad: 4, costo_unitario: 150000, especificaciones: "Para 100 personas", proveedor: "Operador", disponible: true },
  { categoria: "logistica", nombre: "Caja de prensa", cantidad: 1, costo_unitario: 800000, especificaciones: "20 canales", proveedor: "Operador", disponible: true },
  { categoria: "audiovisual", nombre: "Pantalla LED", cantidad: 1, costo_unitario: 2500000, especificaciones: "3x2 mts", proveedor: "Operador", disponible: true },
  { categoria: "audiovisual", nombre: "Streaming", cantidad: 1, costo_unitario: 1200000, especificaciones: "2 cámaras", proveedor: "Operador", disponible: true },
  { categoria: "talento_humano", nombre: "Maestro de ceremonia", cantidad: 1, costo_unitario: 0, especificaciones: "Perfil institucional", proveedor: "ARM", disponible: true },
  { categoria: "talento_humano", nombre: "Registro fotográfico", cantidad: 1, costo_unitario: 0, especificaciones: "Profesional", proveedor: "ARM", disponible: true },
  { categoria: "alimentacion", nombre: "Estación de café", cantidad: 1, costo_unitario: 450000, especificaciones: "Tipo ejecutivo", proveedor: "Operador", disponible: false },
];

export const PLANTILLAS_ITEMS: Record<string, Omit<(typeof ITEMS_LANZAMIENTO_LIGA)[0], "disponible">[]> = {
  rueda_prensa: [
    { categoria: "logistica", nombre: "Micrófonos", cantidad: 2, costo_unitario: 120000, especificaciones: "Inalámbricos", proveedor: "Operador" },
    { categoria: "audiovisual", nombre: "Backdrop institucional", cantidad: 1, costo_unitario: 800000, especificaciones: "3x2 m", proveedor: "Operador" },
    { categoria: "alimentacion", nombre: "Refrigerio prensa", cantidad: 1, costo_unitario: 350000, especificaciones: "20 personas", proveedor: "Operador" },
  ],
  mesa_tecnica: [
    { categoria: "alimentacion", nombre: "Desayuno ejecutivo", cantidad: 1, costo_unitario: 450000, especificaciones: "20 pax", proveedor: "Operador" },
    { categoria: "logistica", nombre: "Sala de trabajo", cantidad: 1, costo_unitario: 600000, especificaciones: "U-shaped", proveedor: "Operador" },
    { categoria: "audiovisual", nombre: "Proyector", cantidad: 1, costo_unitario: 200000, especificaciones: "HD", proveedor: "Operador" },
  ],
  evento_masivo: [
    { categoria: "espacios", nombre: "Salón principal", cantidad: 1, costo_unitario: 5000000, especificaciones: "100+ pax", proveedor: "Operador" },
    { categoria: "audiovisual", nombre: "Sonido + pantallas", cantidad: 1, costo_unitario: 3500000, especificaciones: "Evento plenario", proveedor: "Operador" },
    { categoria: "alimentacion", nombre: "Almuerzo tipo buffet", cantidad: 1, costo_unitario: 800000, especificaciones: "100 pax", proveedor: "Operador" },
    { categoria: "logistica", nombre: "Registro y acreditación", cantidad: 1, costo_unitario: 400000, especificaciones: "100 pax", proveedor: "Operador" },
  ],
  jornada_territorial: [
    { categoria: "material_pop", nombre: "Pendones y material POP", cantidad: 1, costo_unitario: 800000, especificaciones: "Jornada territorial", proveedor: "Operador" },
    { categoria: "logistica", nombre: "Carpa móvil", cantidad: 1, costo_unitario: 600000, especificaciones: "30 pax", proveedor: "Operador" },
    { categoria: "alimentacion", nombre: "Refrigerio", cantidad: 1, costo_unitario: 350000, especificaciones: "30 pax", proveedor: "Operador" },
  ],
};
