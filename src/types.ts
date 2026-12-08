import { Timestamp } from 'firebase/firestore';

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

// ============ NIVEL 1: ESTRUCTURA BASE ============

export interface Productor {
  id: string;
  nombre: string;
  empresa: string;
  email: string;
  createdAt: Timestamp;
}

export type ModoGestionZafra = 'MANUAL' | 'POR_COSECHA' | 'POR_FECHA_FIJA';

export interface GestionZafraConfig {
  modo: ModoGestionZafra;
  mesApertura?: number;
  diaApertura?: number;
  abrirSiguienteAutomatico?: boolean;
  /** YYYY-MM-DD — evita re-ejecutar apertura por fecha el mismo día */
  ultimaAperturaAutomatica?: string;
}

/** Moneda de inputs CanaROI */
export type MonedaEconomica = 'pesos' | 'usd';

export type ModoAmortizacion = 'POR_AÑOS' | 'POR_ZAFRAS_CERRADAS';

/**
 * Parámetros económicos reutilizables (memoria de empresa).
 * Prefill de CanaROI y cierre de zafra con economía ON.
 */
export interface ParametrosCanaroi {
  tipoCambio?: number;
  tipoCambioFuente?: 'oficial' | 'blue' | 'manual';
  precioBolsa?: number;
  rtoFabrilPorcent?: number;
  trashPorcent?: number;
  participacionCañeroPorcent?: number;
  descEEAOCPorcent?: number;
  descIPAATPorcent?: number;
  arriendoBolsas?: number;
  administracion?: number;
  administracionMoneda?: MonedaEconomica;
  costoCosecha?: number;
  costoCosechaMoneda?: MonedaEconomica;
  costoArranque?: number;
  costoArranqueMoneda?: MonedaEconomica;
  costoFleteKm?: number;
  costoFleteKmMoneda?: MonedaEconomica;
  /** Distancia default al ingenio si el lote no tiene la propia */
  distanciaKmDefault?: number;
}

/**
 * Gestión económica opcional por empresa (mismo patrón que gestionZafra).
 * OFF = modo técnico de campo sin precios ni CanaROI.
 */
export interface GestionEconomicaConfig {
  habilitada: boolean;
  /** true una vez el usuario guarda en Configuración (deja de inferirse) */
  configExplicita?: boolean;
  /** @deprecated usar configExplicita */
  configExplícita?: boolean;
  modoAmortizacion?: ModoAmortizacion;
  /** Default sugerido 5 (CanaROI); el usuario puede poner 7, etc. */
  añosAmortizacionPlantacion?: number;
  parametrosCanaroi?: ParametrosCanaroi;
}

/** Entidad de negocio bajo una cuenta (un usuario puede tener varios) */
export interface ProductorNegocio {
  id: string;
  nombre: string;
  empresa?: string;
  activo: boolean;
  onboardingCompleto?: boolean;
  gestionZafra?: GestionZafraConfig;
  gestionEconomica?: GestionEconomicaConfig;
  createdAt: Timestamp;
}

// ============ CANAROI — SIMULACIONES GUARDADAS ============

/** Snapshot de inputs del motor (valores por ha). */
export interface SimulacionCanaroiInputsSnap {
  tipoCambio: number;
  precioBolsa: number;
  tch: number;
  rtoFabril: number;
  trash: number;
  participacionCañero: number;
  descEEAOC: number;
  descIPAAT: number;
  edad: string;
  modoAmortizacion: ModoAmortizacion;
  añosAmortizacion: number;
  zafrasCerradas?: number;
  costoPlantacion: number;
  costoPlantacionMoneda: MonedaEconomica;
  arriendoBolsas: number;
  costoManejoUsdHa: number;
  costoCosecha: number;
  costoCosechaMoneda: MonedaEconomica;
  costoArranque: number;
  costoArranqueMoneda: MonedaEconomica;
  costoFleteKm: number;
  costoFleteKmMoneda: MonedaEconomica;
  distanciaKm: number;
  administracion: number;
  administracionMoneda: MonedaEconomica;
}

export interface SimulacionCanaroiResultadosSnap {
  bolsasNetas: number;
  ingresoTotalPesos: number;
  egresoTotalPesos: number;
  margenPesos: number;
  margenUsd: number;
  rentabilidad: number;
  margenBolsas: number;
  breakevenBolsa: number;
  amortizacionPesos: number;
  arriendoPesos: number;
  costoManejoPesos: number;
  cosechaFletePesos: number;
  administracionPesos: number;
}

/**
 * Simulación CanaROI persistida.
 * El motor siempre es /ha; superficieHa permite totales del cañaveral/lote.
 */
export interface SimulacionCanaroi {
  id: string;
  nombre: string;
  /** Superficie del cañaveral/zafra al simular (ha) */
  superficieHa: number;
  inputs: SimulacionCanaroiInputsSnap;
  resultados: SimulacionCanaroiResultadosSnap;
  /** Totales = resultados × superficieHa */
  totales: {
    ingresoPesos: number;
    egresoPesos: number;
    margenPesos: number;
    margenUsd: number;
  };
  /** Vínculo opcional a estructura */
  estId?: string;
  loteId?: string;
  cañaveralId?: string;
  zafraId?: string;
  cañaveralNombre?: string;
  zafraPeriodo?: string;
  loteNombre?: string;
  avisos?: string[];
  usuarioNombre: string;
  usuarioEmail?: string;
  usuarioUid: string;
  createdAt: Timestamp;
}

/** Campos comunes de baja lógica (papelera) */
export interface SoftDeleteFields {
  eliminado?: boolean;
  eliminadoAt?: Timestamp;
  eliminadoPorNombre?: string;
  eliminadoPorEmail?: string;
}

export type TipoEntidadEstructura = 'ESTABLECIMIENTO' | 'LOTE' | 'CAÑAVERAL';

export type AccionAuditoria =
  | 'CREACION'
  | 'EDICION'
  | 'ELIMINACION'
  | 'RESTAURACION';

export interface EntradaAuditoria {
  id: string;
  tipo: TipoEntidadEstructura;
  accion: AccionAuditoria;
  entidadId: string;
  entidadNombre: string;
  estId?: string;
  loteId?: string;
  cañaveralId?: string;
  detalle: string;
  usuarioNombre: string;
  usuarioEmail?: string;
  fecha: Timestamp;
}

export interface Establecimiento extends SoftDeleteFields {
  id: string;
  productorId: string;
  nombre: string;
  /** Zona agroecológica */
  zona: string;
  departamento?: string;
  provincia?: string;
  /** Polígono opcional del establecimiento (límite general) */
  poligono?: GeoJSONPolygon;
  createdAt: Timestamp;
}

export type RiegoTipo = 'SI' | 'NO' | 'DRIP';

export interface Lote extends SoftDeleteFields {
  id: string;
  establecimientoId: string;
  nombre: string;
  superficieTotalHa: number;
  latitud: number;
  longitud: number;
  regionAgroecologica: string;
  clasificacionSuelo: string; // USDA
  napaFreatica: 'SI' | 'NO';
  pluviometro: string;
  posibilidadRiego: 'SI' | 'NO';
  riegoInstalado: RiegoTipo;
  poligonoKMZ?: string; // URL Firebase Storage
  poligono?: GeoJSONPolygon;
  /** Distancia promedio al ingenio (km) — prefill de flete en CanaROI */
  distanciaIngenioKm?: number;
  disponible: boolean;
  createdAt: Timestamp;
}

// ============ NIVEL 2: PLANTACIONES PERENNES ============

export type EdadCañaveral = 'PLANTA' | 'SOCA_1' | 'SOCA_2' | 'SOCA_3' | 'SOCA_4' | 'SOCA_5' | 
  'SOCA_6' | 'SOCA_7' | 'SOCA_8' | 'SOCA_9' | 'SOCA_10' | 'SOCA_11' | 'SOCA_12' | 'SOCA_13' | 'SOCA_14' | 'SOCA_15';

export type MetodoPlantacion = 'MANUAL' | 'MECANICA' | 'SEMIMECANICA';
export type UnidadSuperficie = 'HA' | 'SURCOS';

export interface SuperficiePlantada {
  ha: number;
  surcos: number;
  unidadActiva: UnidadSuperficie;
}

export interface ActividadEstructural {
  tipo: 'REPLANTIO_PARCIAL' | 'ENMIENDA_SUELO' | 'OTRO';
  fecha: Timestamp;
  descripcion: string;
}

export interface PoligonoVariedad {
  variedad: string;
  geoJSON: GeoJSONPolygon;
}

export interface SustainabilityMetrics {
  bonsucroCompliant: boolean;
  envImpactScore: number; // 0-100
  waterSavingsPercent: number;
  soilHealthScore: number;
}

export interface Cañaveral {
  id: string;
  loteId: string;
  idPlant: string; // e.g., 'C1-1'
  cultivo: 'CAÑA_AZUCAR' | 'SOJA' | string;
  fechaPlantacion: Timestamp;
  variedad: string;
  distanciamientoSurcos: number; // cm, max 200
  plantasPorMetro: number;
  plantasPorHa: number;
  superficiePlantada: SuperficiePlantada;
  analisisRSDPorcent: number;
  origenSemilla: string;
  fosforoBaseKgHa: number;
  metodoPlantacion: MetodoPlantacion;
  contratista?: string;
  fechaDescepe?: Timestamp | null;
  comentariosUtiles?: string;
  actividadesEstructurales: ActividadEstructural[];
  poligonosVariedades?: PoligonoVariedad[];
  edad: EdadCañaveral;
  amortizacionPlantacion: number; // años, default 5
  sustainabilityMetrics: SustainabilityMetrics;
  activo: boolean;
  createdAt: Timestamp;
}

// ============ NIVEL 3: ZAFRA ANUAL ============

export type IrrigacionTipo = 'DRIP' | 'TRADICIONAL' | 'NONE';

export interface DriversZafra {
  dolar: number; // default 1000
  rtoTha: number;
  rdtoFabrilPorcent: number;
  participacionIngenio: number;
  arriendoBolsas: number; // default 14
  irrigationType: IrrigacionTipo;
  precioAzucarUSDTon: number;
}

// --- TAREAS (v1) ---

export type CategoriaTarea =
  | 'AGROQUIMICOS'
  | 'FERTILIZACION'
  | 'MANUAL'
  | 'MECANICA'
  | 'COSECHA'
  | 'FLETE'
  | 'RIEGO';

export type EstadoTarea = 'EN_PLAN' | 'PLAN_APROBADO' | 'LABOR_EJECUTADA';

export const ESTADO_TAREA_LABELS: Record<EstadoTarea, string> = {
  EN_PLAN: 'En Plan',
  PLAN_APROBADO: 'Plan Aprobado',
  LABOR_EJECUTADA: 'Labor Ejecutada',
};

export interface InsumoTarea {
  nombre: string;
  dosisHa: number;
  costoUnitario: number;
}

export interface InsumoTareaConSubtotal extends InsumoTarea {
  subtotal: number;
}

export interface PlantillaTarea {
  id: string;
  nombre: string;
  categoria: CategoriaTarea;
  descripcion?: string;
  insumos: InsumoTarea[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
  notas?: string;
  activa: boolean;
  createdAt: Timestamp;
}

export interface TareaZafra {
  id: string;
  plantillaId?: string;
  nombre: string;
  categoria: CategoriaTarea;
  estado: EstadoTarea;
  superficieHa: number;
  insumos: InsumoTareaConSubtotal[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
  costoTotal: number;
  fechaPlanificada?: Timestamp;
  fechaEjecucion?: Timestamp;
  contratista?: string;
  maquina?: string;
  /** Responsable operativo (texto libre; copiado desde OT al crear) */
  responsable?: string;
  /** Agrupador Orden de Trabajo (productor-level) */
  ordenTrabajoId?: string;
  notas?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============ ÓRDENES DE TRABAJO (tareas de zafra multilote) ============

export type EstadoOrdenTrabajo = 'ABIERTA' | 'CERRADA' | 'ANULADA';

export interface OrdenTrabajo {
  id: string;
  codigo: string;
  titulo: string;
  estado: EstadoOrdenTrabajo;
  fechaPlanificada?: Timestamp;
  responsable?: string;
  notas?: string;
  plantillaId?: string;
  plantillaNombre?: string;
  cantidadTareas: number;
  resumenEstados?: Partial<Record<EstadoTarea, number>>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Línea de OT: apunta a una tarea de zafra real */
export interface OrdenTrabajoLinea {
  id: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
  zafraId: string;
  tareaId: string;
  plantillaId?: string;
  nombreLabor: string;
  estNombre?: string;
  loteNombre?: string;
  cañaveralLabel?: string;
  zafraPeriodo?: string;
  superficieHa?: number;
}

// --- ENTIDADES MVP ---

export type EstadoZafra = 'ABIERTA' | 'CERRADA';

export interface Zafra {
  id: string;
  cañaveralId: string;
  periodo: string;
  /** @deprecated usar periodo */
  campaña?: string;
  estado: EstadoZafra;
  tch?: number;
  toneladas?: number;
  bolsas?: number;
  precioBolsa?: number;
  costoTareasUsd?: number;
  costoAmortizacionUsd?: number;
  costoTotalUsd?: number;
  margenNetoHa?: number;
  createdAt: Timestamp;
  closedAt?: Timestamp;
}

export interface CañaveralMVP extends SoftDeleteFields {
  id: string;
  loteId: string;
  nombre: string;
  variedad: string;
  edad: EdadCañaveral;
  /**
   * Cosechas previas a Cana-Data (derivadas de la fecha de plantación al alta).
   * edad = f(ciclosPrevios + zafras CERRADA en la app).
   * Opcional en docs legacy; se infiere como edad − cerradas en app.
   */
  ciclosPrevios?: number;
  superficieHa: number;
  fechaPlantacion: Timestamp;
  fechaDescepe?: Timestamp | null;
  /** false tras descepe; no suma en superficie del lote */
  activo?: boolean;
  poligono?: GeoJSONPolygon;
  /**
   * Inversión total de implantación en USD (amortizable en CanaROI).
   * Se sincroniza como suma de TODAS las tareas de cañaveral
   * (preparación de suelo, plantación, semilla, etc.) — no tareas de zafra.
   */
  costoPlantacionUsd?: number;
  createdAt: Timestamp;
}

export type TipoTareaCañaveral = 'PREPARACION_SUELO' | 'PLANTACION';

export type AccionHistorialTarea = 'CREACION' | 'EDICION' | 'CAMBIO_ESTADO';

export interface EntradaHistorialTarea {
  id: string;
  fecha: Timestamp;
  usuarioNombre: string;
  usuarioEmail?: string;
  accion: AccionHistorialTarea;
  detalle: string;
}

export interface TareaCañaveral {
  id: string;
  cañaveralId: string;
  tipo: TipoTareaCañaveral;
  nombre: string;
  estado: EstadoTarea;
  superficieHa: number;
  insumos: InsumoTareaConSubtotal[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
  costoTotal: number;
  fechaEjecucion?: Timestamp;
  notas?: string;
  historial?: EntradaHistorialTarea[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============ SUB-ACTIVIDADES DE ZAFRA ============

export interface EventoLluvia {
  id: string;
  zafraId: string;
  pluviometro: string;
  fecha: Timestamp;
  mm: number;
  createdAt: Timestamp;
}

export type TipoOrdenTrabajo = 'AGROQUIMICOS' | 'FERTILIZACION' | 'MANUAL' | 'MECANICA' | 'COSECHA' | 'FLETE' | 'IRRIGATION';
export type TipoFertilizacion = 'BASE' | 'FOLIAR' | 'ORGANICO';

export interface NutrienteAplicado {
  N: number;
  P2O5: number;
  S: number;
  K2O?: number;
}

export interface InsumoOrden {
  idInsumo: string;
  dosisHa: number;
  cantidadTanqueCalculada: number; // auto
  nutrientes?: NutrienteAplicado;
}

/** Modelo legacy de simulador / monitores (no es la OT operativa multilote) */
export interface OrdenTrabajoLegacy {
  id: string;
  zafraId: string;
  tipo: TipoOrdenTrabajo;
  insumos: InsumoOrden[];
  tipoFertilizacion?: TipoFertilizacion;
  descompactacion: boolean;
  maquina?: string;
  contratista?: string;
  combustible?: number;
  fechaEjecucion: Timestamp;
  costoHa: number;
  waterSavings?: number; // % para drip
  createdAt: Timestamp;
}

export interface MalezaMonitoreo {
  nombre: string;
  gravedad: 1 | 2 | 3 | 4 | 5;
  comentario?: string;
  fotoUrls: string[];
}

export interface MonitoreoMalezas {
  id: string;
  zafraId: string;
  malezas: MalezaMonitoreo[];
  fecha: Timestamp;
  createdAt: Timestamp;
}

export interface EnfermedadPlagaMonitoreo {
  nombre: string;
  gravedad: 1 | 2 | 3 | 4 | 5;
  comentario?: string;
  fotoUrls: string[];
}

export interface MonitoreoEnfermedadesPlagas {
  id: string;
  zafraId: string;
  enfermedadesPlagas: EnfermedadPlagaMonitoreo[];
  fecha: Timestamp;
  createdAt: Timestamp;
}

export interface MedicionStand {
  id: string;
  zafraId: string;
  plantasPorMetroLineal: number;
  comparacionEstandar: {
    esperado: number;
    variacionPorcentual: number;
  };
  fecha: Timestamp;
  createdAt: Timestamp;
}

export interface NutrienteAplicadoControl {
  nutriente: string;
  cantidadKgHa: number;
}

export interface ControlFertilizacion {
  id: string;
  zafraId: string;
  nutrientesAplicados: NutrienteAplicadoControl[];
  eficiencia: number; // %
  fecha: Timestamp;
  createdAt: Timestamp;
}

export type TipoTareaMecanica = 'RASTRA_C_ROLO' | 'RASTRA_S_ROLO' | 'SUBSOLADOR' | 
  'BAJAR_BORDO' | 'DESCEPAR' | 'DESCOMPACTACION' | string;

export interface TareaMecanica {
  id: string;
  zafraId: string;
  tipo: TipoTareaMecanica;
  superficieHa: number;
  fecha: Timestamp;
  costoHa: number;
  createdAt: Timestamp;
}

export type CondicionCosecha = 'MUY_BLANDA' | 'BLANDA' | 'NORMAL' | 'SECA' | 'SIN_DATO';

export interface ToneladaDiaria {
  fecha: Timestamp;
  toneladas: number;
}

export interface Cosecha {
  id: string;
  zafraId: string;
  inicio: Timestamp;
  fin?: Timestamp | null;
  diasZafra: number;
  condicion: CondicionCosecha;
  superficieCosechadaHa: number;
  toneladasTotales: number;
  tch: number;
  trashPorcent: number;
  rdtoFabrilPorcent: number;
  tah: number;
  toneladasDiarias: ToneladaDiaria[];
  finalizada: boolean;
  createdAt: Timestamp;
}

// ============ ANEXOS (CATÁLOGOS GLOBALES) ============

export type CategoriaInsumo = 'HERBICIDAS' | 'FERTILIZANTES' | 'ORGANICOS' | 'INSECTICIDAS' | 'FUNGICIDAS';

export interface CostoHistorico {
  año: number;
  costoARS: number;
  dolar: number;
  costoUSD?: number;
}

export interface Insumo {
  id: string;
  marca: string;
  categoria: CategoriaInsumo;
  laboratorio: string;
  presentacion: string;
  nombreComun: string;
  mecanismoAccion: string;
  grupoHRAC: string;
  familiaQuimica: string;
  costoDosisHaUSD: number;
  dosisLtKgHa: number;
  costosHistoricos: CostoHistorico[];
  createdAt: Timestamp;
}

export type CategoriaLabor = 'PREPARACION' | 'PLANTACION' | 'FERTILIZACION' | 'CULTIVO' | 'COSECHA' | 'RIEGO';

export interface Labor {
  id: string;
  categoria: CategoriaLabor;
  labor: string;
  costosHistoricos: CostoHistorico[];
  createdAt: Timestamp;
}

export interface Campaña {
  id: string;
  nombre: string; // 'YYYY-YYYY'
  activa: boolean;
  createdAt: Timestamp;
}

// ============ SIMULADOR FINANCIERO ============

export interface EgresoDetalle {
  concepto: string;
  costoHa: number;
  costoTotal: number;
}

export interface ResultadosSimulador {
  ingresos: {
    totalHa: number;
    totalSco: number;
    totalBolsas: number;
  };
  egresos: {
    totalHa: number;
    detalles: EgresoDetalle[];
  };
  margenNeto: {
    porHa: number;
    porSco: number;
    porBolsas: number;
  };
  rentabilidad: number; // %
  sustainabilityScore: number; // 0-100
  proyeccionSocas: {
    edad: EdadCañaveral;
    tch: number;
    margenHa: number;
    sustainabilityImpact: number;
  }[];
}

// ============ YIELDS FORECAST (IA + GIS) ============

export interface YieldForecast {
  predictedTCH: number;
  confidence: number; // 0-1
  factores: {
    stand: number;
    lluvia: number;
    edad: number;
    clima: number;
  };
  tendenciaHistorica: {
    edad: EdadCañaveral;
    tch: number;
  }[];
}

// ============ AUTH & USER ============

export interface User {
  uid: string;
  email: string;
  nombre: string;
  rol: 'ADMIN' | 'PRODUCTOR' | 'OPERADOR';
  createdAt: Timestamp;
}

// ============ GIS & MAPS ============

export interface PoligonoKMZ {
  loteId: string;
  geoJSON: GeoJSONPolygon;
  area: number; // ha
}

export interface YieldsHeatmapData {
  loteId: string;
  tch: number;
  color: string; // hex color basado en yield
}
