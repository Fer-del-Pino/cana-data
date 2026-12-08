import { InsumoTarea, InsumoTareaConSubtotal, EstadoTarea } from '../types';

export function calcularCostoTarea(
  insumos: InsumoTarea[],
  costoManoObraHa: number,
  costoMaquinariaHa: number,
  costoContratistaHa: number,
  superficieHa: number
): { insumos: InsumoTareaConSubtotal[]; costoTotal: number } {
  const insumosConSubtotal = insumos.map((i) => ({
    ...i,
    subtotal: i.dosisHa * i.costoUnitario * superficieHa,
  }));
  const costoInsumos = insumosConSubtotal.reduce((s, i) => s + i.subtotal, 0);
  const costoLabores =
    (costoManoObraHa + costoMaquinariaHa + costoContratistaHa) * superficieHa;
  return { insumos: insumosConSubtotal, costoTotal: costoInsumos + costoLabores };
}

export function tareaCuentaEnCostoZafra(estado: EstadoTarea): boolean {
  return estado === 'PLAN_APROBADO' || estado === 'LABOR_EJECUTADA';
}