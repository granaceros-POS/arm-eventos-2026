export type EstadoEvento =
  | "borrador"
  | "solicitado"
  | "en_cotizacion"
  | "aprobado"
  | "en_ejecucion"
  | "ejecutado"
  | "pagado"
  | "cancelado";

export type TipoGasto = "funcionamiento" | "inversion" | "contingencia";
export type TipoEventoConteo = "unitario" | "paquete";
export type RolUsuario = "responsable" | "coordinacion" | "direccion" | "operador_externo";

export interface Linea {
  id: number;
  nombre: string;
  presupuesto_asignado: number;
  color_hex: string;
  icono: string;
  orden: number;
}

export interface Evento {
  id: number;
  codigo: string;
  nombre: string;
  linea_id: number;
  area?: string;
  dependencia_solicitante?: string;
  responsable_arm?: string;
  cargo_responsable?: string;
  correo_responsable?: string;
  telefono_responsable?: string;
  fecha_evento?: string;
  hora_inicio?: string;
  hora_fin?: string;
  municipio?: string;
  direccion?: string;
  descripcion?: string;
  objetivo?: string;
  presupuesto_estimado: number;
  estado: EstadoEvento;
  prioridad: "alta" | "media" | "baja";
  modalidad?: string;
  aforo_estimado?: number;
  perfil_asistentes?: string;
  invitados_especiales?: string;
  servicios_requeridos?: string[];
  notas_facturacion?: string;
  tipo_actividad?: string;
  tipo_gasto?: TipoGasto;
  tipo_conteo?: TipoEventoConteo;
  cantidad_planeada?: number;
  cantidad_ejecutada?: number;
  publico_objetivo?: string;
  alcance_esperado?: string;
  ventana_temporal?: string;
  numero_radicado?: string;
  fecha_radicado?: string;
  asistentes_reales?: number;
  novedades_ejecucion?: string;
  evidencias_notas?: string;
  evidencias_urls?: string[];
  valor_pagado?: number;
  fecha_pago?: string;
  referencia_pago?: string;
}

export interface Item {
  id: number;
  evento_id: number;
  categoria: string;
  nombre: string;
  cantidad: number;
  costo_unitario: number;
  especificaciones?: string;
  proveedor?: string;
  disponible: boolean;
  cumplimiento?: "si" | "no" | "parcial";
  observaciones_ejecucion?: string;
}

export interface CotizacionItem {
  nombre: string;
  precio: number;
}

export interface Cotizacion {
  id: number;
  evento_id: number;
  numero: number;
  proveedor_nombre: string;
  nit?: string;
  total: number;
  items: CotizacionItem[];
  recibida: boolean;
  recomendado: boolean;
  justificacion?: string;
}

export interface Etapa {
  id: number;
  evento_id: number;
  numero: number;
  nombre: string;
  estado: "pendiente" | "completado";
  fecha_completado?: string;
  dato_extra?: string;
}

export interface AuditoriaEntry {
  id: number;
  evento_id?: number;
  accion: string;
  detalle: string;
  rol?: RolUsuario;
  ts: string;
}

export interface Parametros {
  presupuesto_total: number;
  pct_intermediacion: number;
  pct_iva: number;
  edit_pin: string;
}

export interface AppData {
  parametros: Parametros;
  lineas: Linea[];
  eventos: Evento[];
  items: Item[];
  cotizaciones: Cotizacion[];
  etapas: Etapa[];
  auditoria: AuditoriaEntry[];
  nextEventoId: number;
  nextItemId: number;
  nextEtapaId: number;
  nextCotizacionId: number;
  nextAuditoriaId: number;
}

export type PresupuestoTriple = {
  estimado: number;
  comprometido: number;
  ejecutado: number;
  desviacionPct: number;
  semaforo: "verde" | "amarillo" | "rojo";
};
