import {
  calcularAmortizacionPlantacionPesos,
  calcularRentabilidadCanaroi,
  edadAppACanaroi,
} from './calcularRentabilidad';
import { CanaroiInputs } from './types';

const base = (over: Partial<CanaroiInputs> = {}): CanaroiInputs => ({
  tipoCambio: 1000,
  precioBolsa: 25000,
  tch: 70,
  rtoFabril: 0.1,
  trash: 0.08,
  participacionCañero: 0.58,
  descEEAOC: 0.006,
  descIPAAT: 0.0035,
  edad: 'soca2',
  modoAmortizacion: 'POR_AÑOS',
  añosAmortizacion: 5,
  costoPlantacion: 800,
  costoPlantacionMoneda: 'usd',
  arriendoBolsas: 10,
  costoManejoUsdHa: 200,
  costoCosecha: 5,
  costoCosechaMoneda: 'usd',
  costoArranque: 2,
  costoArranqueMoneda: 'usd',
  costoFleteKm: 0.15,
  costoFleteKmMoneda: 'usd',
  distanciaKm: 30,
  administracion: 50,
  administracionMoneda: 'usd',
  ...over,
});

describe('calcularRentabilidadCanaroi', () => {
  it('calcula bolsas netas e ingresos como CanaROI V9.8', () => {
    // azucarTotal = 70 * 0.92 * 0.1 = 6.44 TAH
    // bruta cañero = 6.44 * 0.58 = 3.7352
    // neta = 3.7352 * (1 - 0.006 - 0.0035) = 3.6997122
    // bolsas = 3.6997122 * 1000 / 50 = 73.994244
    const r = calcularRentabilidadCanaroi(
      base({
        costoPlantacion: 0,
        arriendoBolsas: 0,
        costoManejoUsdHa: 0,
        costoCosecha: 0,
        costoArranque: 0,
        costoFleteKm: 0,
        administracion: 0,
      })
    );

    expect(r.azucarTotalTah).toBeCloseTo(6.44, 5);
    expect(r.azucarCañeroBruta).toBeCloseTo(3.7352, 5);
    expect(r.bolsasNetas).toBeCloseTo(73.9943, 3);
    expect(r.ingresoTotalPesos).toBeCloseTo(r.bolsasNetas * 25000, 2);
  });

  it('amortiza por años solo en planta–soca4', () => {
    const enSoca2 = calcularAmortizacionPlantacionPesos({
      costoPlantacion: 1000,
      moneda: 'usd',
      tipoCambio: 1000,
      modo: 'POR_AÑOS',
      añosAmortizacion: 5,
      edad: 'soca2',
    });
    // 1000 USD * 1000 TC / 5 = 200_000 ARS/ha
    expect(enSoca2).toBe(200_000);

    const enSoca5 = calcularAmortizacionPlantacionPesos({
      costoPlantacion: 1000,
      moneda: 'usd',
      tipoCambio: 1000,
      modo: 'POR_AÑOS',
      añosAmortizacion: 5,
      edad: 'soca5plus',
    });
    expect(enSoca5).toBe(0);
  });

  it('amortiza por zafras cerradas sin mirar edad', () => {
    const r = calcularAmortizacionPlantacionPesos({
      costoPlantacion: 1000,
      moneda: 'usd',
      tipoCambio: 1000,
      modo: 'POR_ZAFRAS_CERRADAS',
      añosAmortizacion: 5,
      edad: 'soca5plus',
      zafrasCerradas: 4,
    });
    // 1_000_000 ARS / 4
    expect(r).toBe(250_000);
  });

  it('rentabilidad es 0 si no hay egresos (evita Infinity)', () => {
    const r = calcularRentabilidadCanaroi(
      base({
        costoPlantacion: 0,
        arriendoBolsas: 0,
        costoManejoUsdHa: 0,
        costoCosecha: 0,
        costoArranque: 0,
        costoFleteKm: 0,
        administracion: 0,
      })
    );
    expect(r.egresoTotalPesos).toBe(0);
    expect(r.rentabilidad).toBe(0);
    expect(Number.isFinite(r.rentabilidad)).toBe(true);
  });

  it('mapea edades de la app a CanaROI', () => {
    expect(edadAppACanaroi('PLANTA')).toBe('planta');
    expect(edadAppACanaroi('SOCA_4')).toBe('soca4');
    expect(edadAppACanaroi('SOCA_5')).toBe('soca5plus');
    expect(edadAppACanaroi('SOCA_12')).toBe('soca5plus');
  });

  it('calcula flete como arranque + ($/t/km × km) × tch', () => {
    const r = calcularRentabilidadCanaroi(
      base({
        costoPlantacion: 0,
        arriendoBolsas: 0,
        costoManejoUsdHa: 0,
        administracion: 0,
        costoCosecha: 0,
        costoCosechaMoneda: 'usd',
        costoArranque: 2,
        costoArranqueMoneda: 'usd',
        costoFleteKm: 0.1,
        costoFleteKmMoneda: 'usd',
        distanciaKm: 40,
        tch: 50,
      })
    );
    // arranque: 2 * 50 = 100 USD
    // flete: 0.1 * 40 * 50 = 200 USD
    // total 300 USD * 1000 = 300_000 ARS
    expect(r.cosechaFletePesos).toBeCloseTo(300_000, 0);
    expect(r.impacto10KmPesos).toBeCloseTo(0.1 * 50 * 10 * 1000, 0);
  });
});
