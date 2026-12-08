import { TareaCañaveral, TareaZafra } from '../types';
import { estructuraService } from './estructuraService';
import { tareaCañaveralService } from './tareaCañaveralService';
import { tareaService } from './tareaService';
import { zafraService, getZafraPeriodo } from './zafraService';
import { establecimientoService } from './establecimientoService';
import { cañaveralService } from './cañaveralService';
import { loteService } from './loteService';

export interface TareaCañaveralConContexto extends TareaCañaveral {
  prodId: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
  estNombre: string;
  loteNombre: string;
  cañaveralNombre: string;
}

export interface TareaZafraConContexto extends TareaZafra {
  prodId: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
  zafraId: string;
  estNombre: string;
  loteNombre: string;
  cañaveralNombre: string;
  zafraPeriodo: string;
}

export interface FiltrosTareas {
  fechaDesde?: string;
  fechaHasta?: string;
  estId?: string;
  loteId?: string;
  tipo?: string;
  estado?: string;
}

const enRangoFecha = (ms: number, filtros: FiltrosTareas): boolean => {
  if (filtros.fechaDesde) {
    const desde = new Date(filtros.fechaDesde).getTime();
    if (ms < desde) return false;
  }
  if (filtros.fechaHasta) {
    const hasta = new Date(`${filtros.fechaHasta}T23:59:59`).getTime();
    if (ms > hasta) return false;
  }
  return true;
};

export const tareasListadoService = {
  getTodasTareasCañaveral: async (
    uid: string,
    prodId: string
  ): Promise<TareaCañaveralConContexto[]> => {
    const cañaverales = await estructuraService.getCañaveralesConContexto(uid, prodId);
    const resultado: TareaCañaveralConContexto[] = [];

    for (const c of cañaverales) {
      const tareas = await tareaCañaveralService.getTareas(uid, {
        prodId,
        estId: c.estId,
        loteId: c.loteId,
        cañaveralId: c.id,
      });
      for (const t of tareas) {
        resultado.push({
          ...t,
          prodId,
          estId: c.estId,
          loteId: c.loteId,
          cañaveralId: c.id,
          estNombre: c.estNombre,
          loteNombre: c.loteNombre,
          cañaveralNombre: c.nombre,
        });
      }
    }

    return resultado.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  },

  getTodasTareasZafra: async (uid: string, prodId: string): Promise<TareaZafraConContexto[]> => {
    const zafras = await zafraService.getTodasLasZafras(uid, prodId);
    const resultado: TareaZafraConContexto[] = [];

    const estCache = new Map<string, string>();
    const loteCache = new Map<string, string>();
    const cañaveralCache = new Map<string, string>();

    for (const zafra of zafras) {
      const estKey = zafra.estId;
      const loteKey = `${zafra.estId}-${zafra.loteId}`;
      const cañKey = `${zafra.estId}-${zafra.loteId}-${zafra.cañaveralId}`;

      if (!estCache.has(estKey)) {
        const est = await establecimientoService.getEstablecimiento(uid, prodId, zafra.estId);
        estCache.set(estKey, est?.nombre ?? '—');
      }
      if (!loteCache.has(loteKey)) {
        const lote = await loteService.getLote(uid, prodId, zafra.estId, zafra.loteId);
        loteCache.set(loteKey, lote?.nombre ?? '—');
      }
      if (!cañaveralCache.has(cañKey)) {
        const c = await cañaveralService.getCañaveral(
          uid,
          prodId,
          zafra.estId,
          zafra.loteId,
          zafra.cañaveralId
        );
        cañaveralCache.set(cañKey, c?.nombre ?? '—');
      }

      const tareas = await tareaService.getTareas(
        uid,
        {
          prodId,
          estId: zafra.estId,
          loteId: zafra.loteId,
          cañaveralId: zafra.cañaveralId,
        },
        zafra.id
      );

      for (const t of tareas) {
        resultado.push({
          ...t,
          prodId,
          estId: zafra.estId,
          loteId: zafra.loteId,
          cañaveralId: zafra.cañaveralId,
          zafraId: zafra.id,
          estNombre: estCache.get(estKey)!,
          loteNombre: loteCache.get(loteKey)!,
          cañaveralNombre: cañaveralCache.get(cañKey)!,
          zafraPeriodo: getZafraPeriodo(zafra),
        });
      }
    }

    return resultado.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  },

  filtrarTareasCañaveral: (
    tareas: TareaCañaveralConContexto[],
    filtros: FiltrosTareas
  ): TareaCañaveralConContexto[] =>
    tareas.filter((t) => {
      if (filtros.estId && t.estId !== filtros.estId) return false;
      if (filtros.loteId && t.loteId !== filtros.loteId) return false;
      if (filtros.tipo && t.tipo !== filtros.tipo) return false;
      if (!enRangoFecha(t.createdAt.toMillis(), filtros)) return false;
      return true;
    }),

  filtrarTareasZafra: (
    tareas: TareaZafraConContexto[],
    filtros: FiltrosTareas
  ): TareaZafraConContexto[] =>
    tareas.filter((t) => {
      if (filtros.estId && t.estId !== filtros.estId) return false;
      if (filtros.loteId && t.loteId !== filtros.loteId) return false;
      if (filtros.tipo && t.categoria !== filtros.tipo) return false;
      if (filtros.estado && t.estado !== filtros.estado) return false;
      if (!enRangoFecha(t.createdAt.toMillis(), filtros)) return false;
      return true;
    }),
};