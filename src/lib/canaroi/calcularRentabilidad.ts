import { EdadCañaveral } from '../../types';
import {
  CanaroiInputs,
  CanaroiResultados,
  EdadCanaroi,
  MonedaCanaroi,
} from './types';

/** Edades CanaROI donde se aplica amortización de plantación (Planta → Soca 4). */
export const EDADES_AMORTIZABLES: EdadCanaroi[] = [
  'planta',
  'soca1',
  'soca2',
  'soca3',
  'soca4',
];

export function edadAppACanaroi(edad: EdadCañaveral): EdadCanaroi {
  if (edad === 'PLANTA') return 'planta';
  if (edad === 'SOCA_1') return 'soca1';
  if (edad === 'SOCA_2') return 'soca2';
  if (edad === 'SOCA_3') return 'soca3';
  if (edad === 'SOCA_4') return 'soca4';
  return 'soca5plus';
}

export function labelEdadCanaroi(edad: EdadCanaroi): string {
  switch (edad) {
    case 'planta':
      return 'Caña Planta (Año 1)';
    case 'soca1':
      return 'Soca 1 (Año 2)';
    case 'soca2':
      return 'Soca 2 (Año 3) — Soca Joven';
    case 'soca3':
      return 'Soca 3 (Año 4)';
    case 'soca4':
      return 'Soca 4 (Año 5) — Soca Vieja';
    default:
      return 'Soca 5+ (Año 6+) — Soca Vieja';
  }
}

function aPesos(valor: number, moneda: MonedaCanaroi, tipoCambio: number): number {
  if (moneda === 'usd') return valor * tipoCambio;
  return valor;
}

function aUsd(valor: number, moneda: MonedaCanaroi, tipoCambio: number): number {
  if (moneda === 'pesos') return tipoCambio > 0 ? valor / tipoCambio : 0;
  return valor;
}

/**
 * Motor de rentabilidad CanaROI (port fiel de `_doCalcular` en V9.8).
 * Todos los montos de resultado se expresan en ARS/ha salvo `margenUsd` y desgloses USD.
 */
export function calcularRentabilidadCanaroi(input: CanaroiInputs): CanaroiResultados {
  const tc = input.tipoCambio > 0 ? input.tipoCambio : 0;
  const tch = input.tch;
  const rtoFabril = input.rtoFabril;
  const trash = input.trash;
  const partCañero = input.participacionCañero;
  const descEEAOC = input.descEEAOC;
  const descIPAAT = input.descIPAAT;
  const precioBolsa = input.precioBolsa;

  // ── INGRESOS ──
  const azucarTotalTah = tch * (1 - trash) * rtoFabril;
  const azucarCañeroBruta = azucarTotalTah * partCañero;
  const descEEAOCTah = azucarCañeroBruta * descEEAOC;
  const descIPAATTah = azucarCañeroBruta * descIPAAT;
  const azucarCañeroNeta = azucarCañeroBruta - descEEAOCTah - descIPAATTah;
  const bolsasNetas = (azucarCañeroNeta * 1000) / 50;
  const ingresoTotalPesos = bolsasNetas * precioBolsa;

  // ── EGRESOS ──
  let amortizacionPesos = 0;
  if (input.modoAmortizacion === 'POR_ZAFRAS_CERRADAS') {
    const n = Math.max(1, input.zafrasCerradas ?? 1);
    const cpPesos = aPesos(input.costoPlantacion, input.costoPlantacionMoneda, tc);
    amortizacionPesos = cpPesos / n;
  } else {
    const amortizable = EDADES_AMORTIZABLES.includes(input.edad);
    if (amortizable) {
      const cpPesos = aPesos(input.costoPlantacion, input.costoPlantacionMoneda, tc);
      const años = input.añosAmortizacion > 0 ? input.añosAmortizacion : 5;
      amortizacionPesos = cpPesos / años;
    }
  }

  const arriendoPesos = input.arriendoBolsas * precioBolsa;
  const costoManejoPesos = input.costoManejoUsdHa * tc;

  const cosechaUsd = aUsd(input.costoCosecha, input.costoCosechaMoneda, tc) * tch;
  const arranqueUsd = aUsd(input.costoArranque, input.costoArranqueMoneda, tc) * tch;
  const fleteUsdHaPorKm = aUsd(input.costoFleteKm, input.costoFleteKmMoneda, tc) * tch;
  const fleteUsd = fleteUsdHaPorKm * input.distanciaKm;
  const cosechaFleteUsdHa = cosechaUsd + arranqueUsd + fleteUsd;
  const cosechaFletePesos = cosechaFleteUsdHa * tc;

  const administracionPesos = aPesos(
    input.administracion,
    input.administracionMoneda,
    tc
  );

  const egresoTotalPesos =
    amortizacionPesos +
    arriendoPesos +
    costoManejoPesos +
    cosechaFletePesos +
    administracionPesos;

  // ── MARGEN ──
  const margenPesos = ingresoTotalPesos - egresoTotalPesos;
  const rentabilidad = egresoTotalPesos > 0 ? margenPesos / egresoTotalPesos : 0;
  const margenUsd = tc > 0 ? margenPesos / tc : 0;
  const margenBolsas = precioBolsa > 0 ? margenPesos / precioBolsa : 0;
  const breakevenBolsa = bolsasNetas > 0 ? egresoTotalPesos / bolsasNetas : 0;

  // Impactos (misma lógica que renderResultados en CanaROI)
  const impacto10KmPesos = fleteUsdHaPorKm * 10 * tc;

  const azBruta1pt = azucarTotalTah * 0.01;
  const descFactor = 1 - descEEAOC - descIPAAT;
  const azNeta1pt = azBruta1pt * descFactor;
  const bolsas1pt = (azNeta1pt * 1000) / 50;
  const impacto1PtoParticipacionPesos = bolsas1pt * precioBolsa;

  const azBruta1tch = 1 * (1 - trash) * rtoFabril * partCañero;
  const azNeta1tch = azBruta1tch * descFactor;
  const bolsas1tch = (azNeta1tch * 1000) / 50;
  const ingreso1tch = bolsas1tch * precioBolsa;
  const costoVarPorTon = tch > 0 ? cosechaFletePesos / tch : 0;
  const impacto1TchPesos = ingreso1tch - costoVarPorTon;

  return {
    azucarTotalTah,
    azucarCañeroBruta,
    descEEAOCTah,
    descIPAATTah,
    azucarCañeroNeta,
    bolsasNetas,
    ingresoTotalPesos,
    amortizacionPesos,
    arriendoPesos,
    costoManejoPesos,
    cosechaFletePesos,
    administracionPesos,
    egresoTotalPesos,
    margenPesos,
    margenUsd,
    rentabilidad,
    margenBolsas,
    breakevenBolsa,
    impacto10KmPesos,
    impacto1PtoParticipacionPesos,
    impacto1TchPesos,
    cosechaFleteUsdHa,
    fleteUsdHaPorKm,
  };
}

/**
 * Amortización de plantación en pesos/ha según criterios CanaROI.
 * Útil al cerrar zafra sin correr el simulador completo.
 */
export function calcularAmortizacionPlantacionPesos(params: {
  costoPlantacion: number;
  moneda: MonedaCanaroi;
  tipoCambio: number;
  modo: CanaroiInputs['modoAmortizacion'];
  añosAmortizacion: number;
  edad: EdadCanaroi;
  zafrasCerradas?: number;
}): number {
  return calcularRentabilidadCanaroi({
    tipoCambio: params.tipoCambio,
    precioBolsa: 0,
    tch: 0,
    rtoFabril: 0,
    trash: 0,
    participacionCañero: 0,
    descEEAOC: 0,
    descIPAAT: 0,
    edad: params.edad,
    modoAmortizacion: params.modo,
    añosAmortizacion: params.añosAmortizacion,
    zafrasCerradas: params.zafrasCerradas,
    costoPlantacion: params.costoPlantacion,
    costoPlantacionMoneda: params.moneda,
    arriendoBolsas: 0,
    costoManejoUsdHa: 0,
    costoCosecha: 0,
    costoCosechaMoneda: 'pesos',
    costoArranque: 0,
    costoArranqueMoneda: 'pesos',
    costoFleteKm: 0,
    costoFleteKmMoneda: 'pesos',
    distanciaKm: 0,
    administracion: 0,
    administracionMoneda: 'pesos',
  }).amortizacionPesos;
}
