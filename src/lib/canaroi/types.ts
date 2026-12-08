/** Edad simplificada del motor CanaROI (horizonte de amortización). */
export type EdadCanaroi =
  | 'planta'
  | 'soca1'
  | 'soca2'
  | 'soca3'
  | 'soca4'
  | 'soca5plus';

export type MonedaCanaroi = 'pesos' | 'usd';

export type ModoAmortizacionCanaroi = 'POR_AÑOS' | 'POR_ZAFRAS_CERRADAS';

/** Inputs del motor de rentabilidad (espejo de `_doCalcular` en CanaROI V9.8). */
export interface CanaroiInputs {
  /** Tipo de cambio ARS por 1 USD */
  tipoCambio: number;
  /** Precio bolsa 50 kg sin IVA, en ARS */
  precioBolsa: number;
  /** Toneladas de caña por hectárea */
  tch: number;
  /** Rendimiento fabril 0–1 (ej. 0.10 = 10%) */
  rtoFabril: number;
  /** Trash / materia extraña 0–1 (ej. 0.08) */
  trash: number;
  /** Participación del cañero 0–1 (base legal 0.58) */
  participacionCañero: number;
  /** Descuento EEAOC sobre azúcar bruta del cañero 0–1 (default 0.006) */
  descEEAOC: number;
  /** Descuento IPAAT sobre azúcar bruta del cañero 0–1 (default 0.0035) */
  descIPAAT: number;
  /** Edad del cultivo para amortización */
  edad: EdadCanaroi;
  /**
   * Modo de amortización.
   * POR_AÑOS: costoPlantacionPesos / añosAmortizacion (0 si edad fuera de planta–soca4).
   * POR_ZAFRAS_CERRADAS: costoPlantacionPesos / max(1, zafrasCerradas).
   */
  modoAmortizacion: ModoAmortizacionCanaroi;
  /** Años de amortización (std 5). Solo POR_AÑOS. */
  añosAmortizacion: number;
  /** Cantidad de zafras cerradas del cañaveral. Solo POR_ZAFRAS_CERRADAS. */
  zafrasCerradas?: number;
  /** Costo total de plantación en la moneda indicada (por ha) */
  costoPlantacion: number;
  costoPlantacionMoneda: MonedaCanaroi;
  /** Arriendo pactado en bolsas/ha */
  arriendoBolsas: number;
  /** Costo de manejo del ciclo en USD/ha (tareas convertidas o actividades) */
  costoManejoUsdHa: number;
  /** Cosecha por tonelada */
  costoCosecha: number;
  costoCosechaMoneda: MonedaCanaroi;
  /** Arranque (bajada de bandera) por tonelada */
  costoArranque: number;
  costoArranqueMoneda: MonedaCanaroi;
  /** Flete adicional por tonelada y km */
  costoFleteKm: number;
  costoFleteKmMoneda: MonedaCanaroi;
  /** Distancia al ingenio en km */
  distanciaKm: number;
  /** Administración y estructura por ha */
  administracion: number;
  administracionMoneda: MonedaCanaroi;
}

export interface CanaroiResultados {
  azucarTotalTah: number;
  azucarCañeroBruta: number;
  descEEAOCTah: number;
  descIPAATTah: number;
  azucarCañeroNeta: number;
  bolsasNetas: number;
  ingresoTotalPesos: number;
  amortizacionPesos: number;
  arriendoPesos: number;
  costoManejoPesos: number;
  cosechaFletePesos: number;
  administracionPesos: number;
  egresoTotalPesos: number;
  margenPesos: number;
  margenUsd: number;
  /** margen / egresos (0 si egresos = 0) */
  rentabilidad: number;
  margenBolsas: number;
  breakevenBolsa: number;
  /** Impacto en margen $/ha de +10 km de flete (valor positivo = costo extra) */
  impacto10KmPesos: number;
  /** Impacto en ingreso $/ha de +1 pto de participación */
  impacto1PtoParticipacionPesos: number;
  /** Impacto neto $/ha de +1 TCH (ingreso − costo variable cosecha/flete) */
  impacto1TchPesos: number;
  /** Desglose de cosecha+flete en USD/ha (para sensibilidad) */
  cosechaFleteUsdHa: number;
  fleteUsdHaPorKm: number;
}

export const CANAROI_DEFAULTS = {
  rtoFabril: 0.1,
  trash: 0.08,
  participacionCañero: 0.58,
  descEEAOC: 0.006,
  descIPAAT: 0.0035,
  añosAmortizacion: 5,
  arriendoBolsas: 10,
} as const;
