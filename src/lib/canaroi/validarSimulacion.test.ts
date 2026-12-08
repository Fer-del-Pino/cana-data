import { validarInputsCanaroi } from './validarSimulacion';
import { CanaroiInputs } from './types';

const okBase = (): CanaroiInputs => ({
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
});

describe('validarInputsCanaroi', () => {
  it('permite calcular con datos completos', () => {
    const r = validarInputsCanaroi(okBase());
    expect(r.puedeCalcular).toBe(true);
    expect(r.errores).toHaveLength(0);
  });

  it('bloquea sin cosecha o flete', () => {
    const r = validarInputsCanaroi({
      ...okBase(),
      costoCosecha: 0,
      costoFleteKm: 0,
      distanciaKm: 0,
    });
    expect(r.puedeCalcular).toBe(false);
    expect(r.errores.some((e) => e.id === 'cosecha')).toBe(true);
    expect(r.errores.some((e) => e.id === 'flete')).toBe(true);
    expect(r.errores.some((e) => e.id === 'km')).toBe(true);
  });

  it('advierte ROI sin arriendo pero deja calcular', () => {
    const r = validarInputsCanaroi({ ...okBase(), arriendoBolsas: 0 });
    expect(r.puedeCalcular).toBe(true);
    expect(r.avisos.some((a) => a.id === 'arriendo')).toBe(true);
    expect(r.avisos.find((a) => a.id === 'arriendo')?.mensaje).toMatch(/sin arriendo/i);
  });

  it('advierte sin manejo ni implantación', () => {
    const r = validarInputsCanaroi({
      ...okBase(),
      costoManejoUsdHa: 0,
      costoPlantacion: 0,
    });
    expect(r.puedeCalcular).toBe(true);
    expect(r.avisos.some((a) => a.id === 'manejo')).toBe(true);
    expect(r.avisos.some((a) => a.id === 'implantacion')).toBe(true);
  });
});
