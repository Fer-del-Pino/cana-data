import { CategoriaTarea, EstadoTarea } from '../types';
import { tareaCuentaEnCostoZafra } from '../lib/calcularCostoTarea';
import { CATEGORIA_TAREA_LABELS } from '../lib/seedPlantillas';
import { ESTADO_TAREA_LABELS } from '../types';
import { estructuraService } from './estructuraService';
import { tareasListadoService } from './tareasListadoService';
import { zafraService, getZafraPeriodo } from './zafraService';

export interface KpiProductor {
  superficieTotalHa: number;
  cañaverales: number;
  zafrasAbiertas: number;
  zafrasCerradas: number;
  costoTareasUsd: number;
  tareasPorEstado: { estado: EstadoTarea; label: string; cantidad: number }[];
  costosPorCategoria: { categoria: CategoriaTarea; label: string; total: number }[];
  superficiePorEstablecimiento: { nombre: string; ha: number }[];
  margenPorZafra: { periodo: string; margenHa: number; cañaveral: string }[];
}

export const datosProductorService = {
  getResumen: async (
    uid: string,
    prodId: string,
    estId?: string
  ): Promise<KpiProductor> => {
    const [cañaveralesAll, tareasZafraAll, zafrasAll] = await Promise.all([
      estructuraService.getCañaveralesConContexto(uid, prodId),
      tareasListadoService.getTodasTareasZafra(uid, prodId),
      zafraService.getTodasLasZafras(uid, prodId),
    ]);

    const cañaverales = estId
      ? cañaveralesAll.filter((c) => c.estId === estId)
      : cañaveralesAll;
    const tareasZafra = estId
      ? tareasZafraAll.filter((t) => t.estId === estId)
      : tareasZafraAll;
    const zafras = estId ? zafrasAll.filter((z) => z.estId === estId) : zafrasAll;

    const superficieTotalHa = cañaverales
      .filter((c) => c.activo !== false)
      .reduce((s, c) => s + c.superficieHa, 0);

    const estMap = new Map<string, number>();
    for (const c of cañaverales) {
      estMap.set(c.estNombre, (estMap.get(c.estNombre) ?? 0) + c.superficieHa);
    }

    const estados: EstadoTarea[] = ['EN_PLAN', 'PLAN_APROBADO', 'LABOR_EJECUTADA'];
    const tareasPorEstado = estados.map((estado) => ({
      estado,
      label: ESTADO_TAREA_LABELS[estado],
      cantidad: tareasZafra.filter((t) => t.estado === estado).length,
    }));

    // Alineado a zafra: solo tareas aprobadas + ejecutadas cuentan en costos
    const tareasQueCuentan = tareasZafra.filter((t) => tareaCuentaEnCostoZafra(t.estado));
    const catTotals = new Map<CategoriaTarea, number>();
    for (const t of tareasQueCuentan) {
      catTotals.set(t.categoria, (catTotals.get(t.categoria) ?? 0) + t.costoTotal);
    }
    const costosPorCategoria = Array.from(catTotals.entries())
      .map(([categoria, total]) => ({
        categoria,
        label: CATEGORIA_TAREA_LABELS[categoria],
        total,
      }))
      .sort((a, b) => b.total - a.total);

    const margenPorZafra = zafras
      .filter((z) => z.estado === 'CERRADA' && z.margenNetoHa != null)
      .map((z) => {
        const cañ = cañaverales.find(
          (c) =>
            c.estId === z.estId &&
            c.loteId === z.loteId &&
            c.id === z.cañaveralId
        );
        return {
          periodo: getZafraPeriodo(z),
          margenHa: z.margenNetoHa ?? 0,
          cañaveral: cañ?.nombre ?? '—',
        };
      })
      .sort((a, b) => b.margenHa - a.margenHa)
      .slice(0, 8);

    return {
      superficieTotalHa,
      cañaverales: cañaverales.length,
      zafrasAbiertas: zafras.filter((z) => z.estado === 'ABIERTA').length,
      zafrasCerradas: zafras.filter((z) => z.estado === 'CERRADA').length,
      costoTareasUsd: tareasQueCuentan.reduce((s, t) => s + t.costoTotal, 0),
      tareasPorEstado,
      costosPorCategoria,
      superficiePorEstablecimiento: Array.from(estMap.entries()).map(([nombre, ha]) => ({
        nombre,
        ha,
      })),
      margenPorZafra,
    };
  },
};