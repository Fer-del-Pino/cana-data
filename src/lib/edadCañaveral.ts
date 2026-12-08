import { EdadCañaveral } from '../types';
import { getPeriodoZafraActual } from './periodoZafra';

export const EDAD_CAÑAVERAL_LABELS: Record<EdadCañaveral, string> = {
  PLANTA: 'Planta',
  SOCA_1: 'Soca 1',
  SOCA_2: 'Soca 2',
  SOCA_3: 'Soca 3',
  SOCA_4: 'Soca 4',
  SOCA_5: 'Soca 5',
  SOCA_6: 'Soca 6',
  SOCA_7: 'Soca 7',
  SOCA_8: 'Soca 8',
  SOCA_9: 'Soca 9',
  SOCA_10: 'Soca 10',
  SOCA_11: 'Soca 11',
  SOCA_12: 'Soca 12',
  SOCA_13: 'Soca 13',
  SOCA_14: 'Soca 14',
  SOCA_15: 'Soca 15',
};

export const EDADES_CAÑAVERAL: EdadCañaveral[] = Object.keys(
  EDAD_CAÑAVERAL_LABELS
) as EdadCañaveral[];

export const EDAD_MAX_SOCAS = 15;

/** Planta = 0, Soca N = N */
export function edadANumero(edad: EdadCañaveral): number {
  if (edad === 'PLANTA') return 0;
  return parseInt(edad.replace('SOCA_', ''), 10);
}

export function numeroAEdad(n: number): EdadCañaveral {
  if (n <= 0) return 'PLANTA';
  if (n > EDAD_MAX_SOCAS) {
    throw new Error(`La edad máxima es Soca ${EDAD_MAX_SOCAS}.`);
  }
  return `SOCA_${n}` as EdadCañaveral;
}

/** Período zafra (mayo Y – abril Y+1) para una fecha calendario */
export function getPeriodoDesdeFecha(fecha: Date): string {
  const year = fecha.getFullYear();
  const month = fecha.getMonth() + 1;
  const startYear = month >= 5 ? year : year - 1;
  const endShort = ((startYear + 1) % 100).toString().padStart(2, '0');
  return `${startYear}/${endShort}`;
}

export function parsePeriodoInicio(periodo: string): number {
  const [start] = periodo.split('/');
  return parseInt(start, 10);
}

/** Diferencia en años-zafra entre dos períodos (ej. 2024/25 → 2026/27 = 2) */
export function diferenciaPeriodos(desde: string, hasta: string): number {
  return parsePeriodoInicio(hasta) - parsePeriodoInicio(desde);
}

export function periodoMasAnios(periodo: string, anios: number): string {
  const start = parsePeriodoInicio(periodo) + anios;
  const endShort = ((start + 1) % 100).toString().padStart(2, '0');
  return `${start}/${endShort}`;
}

/**
 * Ciclos de cosecha previos a Cana Data + zafras CERRADA en la app.
 * edad = f(ciclosEfectivos).
 */
export function ciclosEfectivos(ciclosPrevios: number, cerradasEnApp: number): number {
  return Math.max(0, ciclosPrevios) + Math.max(0, cerradasEnApp);
}

/** Edad operativa desde ciclos efectivos (1 ciclo / año) */
export function edadDesdeCiclosEfectivos(
  ciclosPrevios: number,
  cerradasEnApp: number = 0
): EdadCañaveral {
  return numeroAEdad(ciclosEfectivos(ciclosPrevios, cerradasEnApp));
}

/**
 * @deprecated Preferir edadDesdeCiclosEfectivos(ciclosPrevios, cerradasEnApp).
 * Mantiene compatibilidad: interpreta el número como ciclos efectivos totales.
 */
export function edadDesdeZafrasCerradas(zafrasCerradas: number): EdadCañaveral {
  return numeroAEdad(zafrasCerradas);
}

/**
 * Ciclos previos inferidos desde la fecha de plantación hasta un período de referencia
 * (por defecto el período zafra actual). Ej. plantación 2024/25 y ref 2026/27 → 2.
 */
export function ciclosPreviosDesdePlantacion(
  fechaPlantacion: Date,
  periodoReferencia?: string
): number {
  const periodoPlantacion = getPeriodoDesdeFecha(fechaPlantacion);
  const periodoRef = periodoReferencia ?? getPeriodoZafraActual();
  return Math.max(0, diferenciaPeriodos(periodoPlantacion, periodoRef));
}

/** Alias histórico del nombre anterior */
export const zafrasCerradasDesdePlantacion = ciclosPreviosDesdePlantacion;

/**
 * Docs legacy sin `ciclosPrevios`: se infiere como edad actual − cerradas en app.
 * Así un SOCA_2 sin zafras en Cana Data conserva 2 ciclos previos.
 */
export function resolverCiclosPrevios(
  cañaveral: { edad: EdadCañaveral; ciclosPrevios?: number },
  cerradasEnApp: number
): number {
  if (typeof cañaveral.ciclosPrevios === 'number' && Number.isFinite(cañaveral.ciclosPrevios)) {
    return Math.max(0, Math.floor(cañaveral.ciclosPrevios));
  }
  return Math.max(0, edadANumero(cañaveral.edad) - Math.max(0, cerradasEnApp));
}

/** Avanza una soca al cerrar la zafra del año */
export function avanzarEdad(edad: EdadCañaveral): EdadCañaveral {
  return numeroAEdad(edadANumero(edad) + 1);
}

/**
 * Período de la zafra que corresponde abrir según plantación y ciclos efectivos
 * (previos + cerradas en app).
 */
export function periodoZafraEsperado(
  fechaPlantacion: Date,
  ciclosEfectivosTotal: number
): string {
  const periodoPlantacion = getPeriodoDesdeFecha(fechaPlantacion);
  return periodoMasAnios(periodoPlantacion, ciclosEfectivosTotal);
}

export interface ValidacionEdadParams {
  fechaPlantacion: Date;
  edad: EdadCañaveral;
  /** Cosechas previas a Cana Data (persistidas o inferidas) */
  ciclosPrevios: number;
  /** Documentos de zafra CERRADA en Firestore */
  cerradasEnApp: number;
  /**
   * Período de la zafra que se abre/valida.
   * Si se omite, no se exige igualdad con el calendario (p. ej. post-cierre mid-season).
   */
  periodoReferencia?: string;
  /**
   * En alta o recálculo por plantación: exige que ciclosPrevios coincida
   * con la diferencia plantación → período actual (o periodoReferencia).
   */
  exigirCoherenciaPlantacion?: boolean;
  fechaDescepe?: Date | null;
}

/**
 * Validación: 1 zafra/año.
 * edad = ciclosPrevios + cerradasEnApp.
 * Al abrir zafra: período = plantación + ciclos efectivos.
 * No exige que edad == diff(plantación, “hoy”) tras un cierre en la misma campaña.
 */
export function validarCoherenciaEdad(params: ValidacionEdadParams): string | null {
  const {
    fechaPlantacion,
    edad,
    ciclosPrevios,
    cerradasEnApp,
    periodoReferencia,
    exigirCoherenciaPlantacion = false,
    fechaDescepe,
  } = params;

  const hoy = new Date();
  hoy.setHours(23, 59, 59, 999);
  if (fechaPlantacion > hoy) {
    return 'La fecha de plantación no puede ser futura.';
  }

  if (fechaDescepe) {
    if (fechaDescepe <= fechaPlantacion) {
      return 'La fecha de descepe debe ser posterior a la plantación.';
    }
    if (fechaDescepe > hoy) {
      return 'La fecha de descepe no puede ser futura.';
    }
  }

  if (ciclosPrevios < 0 || cerradasEnApp < 0) {
    return 'Los ciclos previos y las zafras cerradas no pueden ser negativos.';
  }

  const efectivos = ciclosEfectivos(ciclosPrevios, cerradasEnApp);
  const edadNum = edadANumero(edad);

  if (edadNum !== efectivos) {
    return `La edad (${EDAD_CAÑAVERAL_LABELS[edad]}) no coincide con los ciclos efectivos (${efectivos}: ${ciclosPrevios} previos a Cana Data + ${cerradasEnApp} zafra${cerradasEnApp === 1 ? '' : 's'} cerrada${cerradasEnApp === 1 ? '' : 's'} en la app).`;
  }

  if (exigirCoherenciaPlantacion) {
    const ref = periodoReferencia ?? getPeriodoZafraActual();
    const esperados = ciclosPreviosDesdePlantacion(fechaPlantacion, ref);
    if (ciclosPrevios !== esperados) {
      const periodoPlantacion = getPeriodoDesdeFecha(fechaPlantacion);
      return `La fecha de plantación (${periodoPlantacion}) implica ${esperados} ciclo${esperados === 1 ? '' : 's'} previo${esperados === 1 ? '' : 's'} al período ${ref}, pero se indicaron ${ciclosPrevios}.`;
    }
  }

  if (periodoReferencia) {
    const periodoPlantacion = getPeriodoDesdeFecha(fechaPlantacion);
    const diff = diferenciaPeriodos(periodoPlantacion, periodoReferencia);
    if (diff !== efectivos) {
      const esperado = periodoZafraEsperado(fechaPlantacion, efectivos);
      return `La fecha de plantación (${periodoPlantacion}) no es coherente con la edad ${EDAD_CAÑAVERAL_LABELS[edad]} para el período ${periodoReferencia}. El período de zafra esperado es ${esperado}.`;
    }
  }

  return null;
}
