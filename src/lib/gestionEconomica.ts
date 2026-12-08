import {
  GestionEconomicaConfig,
  ModoAmortizacion,
  ParametrosCanaroi,
  ProductorNegocio,
} from '../types';
import { CANAROI_DEFAULTS } from './canaroi/types';

export const PARAMETROS_CANAROI_DEFAULT: ParametrosCanaroi = {
  tipoCambio: 1000,
  tipoCambioFuente: 'manual',
  precioBolsa: 0,
  rtoFabrilPorcent: CANAROI_DEFAULTS.rtoFabril * 100,
  trashPorcent: CANAROI_DEFAULTS.trash * 100,
  participacionCañeroPorcent: CANAROI_DEFAULTS.participacionCañero * 100,
  descEEAOCPorcent: CANAROI_DEFAULTS.descEEAOC * 100,
  descIPAATPorcent: CANAROI_DEFAULTS.descIPAAT * 100,
  arriendoBolsas: CANAROI_DEFAULTS.arriendoBolsas,
  administracion: 0,
  administracionMoneda: 'usd',
  costoCosecha: 0,
  costoCosechaMoneda: 'usd',
  costoArranque: 0,
  costoArranqueMoneda: 'usd',
  costoFleteKm: 0,
  costoFleteKmMoneda: 'usd',
  distanciaKmDefault: 30,
};

export const GESTION_ECONOMICA_DEFAULT: GestionEconomicaConfig = {
  habilitada: false,
  modoAmortizacion: 'POR_AÑOS',
  añosAmortizacionPlantacion: 5,
  parametrosCanaroi: { ...PARAMETROS_CANAROI_DEFAULT },
  configExplicita: false,
};

function esConfigExplicita(stored: GestionEconomicaConfig | undefined): boolean {
  return Boolean(stored?.configExplicita || stored?.configExplícita);
}

/**
 * Resuelve la config económica de una empresa.
 * - Si el usuario guardó en Configuración → se respeta `habilitada` tal cual (todo o nada).
 * - Sin config guardada → OFF (modo campo). Activar en Configuración muestra costos + CanaROI.
 */
export function getGestionEconomica(
  productor: ProductorNegocio | null | undefined
): GestionEconomicaConfig {
  const stored = productor?.gestionEconomica;
  const base: GestionEconomicaConfig = {
    ...GESTION_ECONOMICA_DEFAULT,
    ...stored,
    parametrosCanaroi: {
      ...PARAMETROS_CANAROI_DEFAULT,
      ...stored?.parametrosCanaroi,
    },
  };

  if (esConfigExplicita(stored) || typeof stored?.habilitada === 'boolean') {
    return {
      ...base,
      habilitada: Boolean(stored?.habilitada),
      configExplicita: esConfigExplicita(stored) || typeof stored?.habilitada === 'boolean',
    };
  }

  return base;
}

export function economiaHabilitada(
  productor: ProductorNegocio | null | undefined
): boolean {
  return getGestionEconomica(productor).habilitada;
}

export function labelModoAmortizacion(modo: ModoAmortizacion): string {
  return modo === 'POR_ZAFRAS_CERRADAS'
    ? 'Dividir entre las zafras cerradas'
    : 'En una cantidad fija de años (sugerido: 5)';
}
