import { CañaveralMVP, Establecimiento, Lote } from '../types';
import { calcularResumenSuperficie } from '../lib/superficieLote';
import { cañaveralService } from './cañaveralService';
import { establecimientoService } from './establecimientoService';
import { loteService } from './loteService';

export interface LoteConEstablecimiento extends Lote {
  estNombre: string;
  plantadoHa: number;
  libreHa: number;
  cantidadCañaverales: number;
}

export interface CañaveralConContexto extends CañaveralMVP {
  estId: string;
  estNombre: string;
  loteNombre: string;
}

/** Árbol de la empresa leído una sola vez (establecimiento → lote → cañaveral). */
export interface ArbolEstructura {
  establecimientos: Establecimiento[];
  lotes: LoteConEstablecimiento[];
  cañaverales: CañaveralConContexto[];
}

export const estructuraService = {
  cargarArbol: async (uid: string, prodId: string): Promise<ArbolEstructura> => {
    const establecimientos = await establecimientoService.getEstablecimientos(uid, prodId);
    const lotes: LoteConEstablecimiento[] = [];
    const cañaverales: CañaveralConContexto[] = [];

    for (const est of establecimientos) {
      const lotesEst = await loteService.getLotesByEstablecimiento(uid, prodId, est.id);
      for (const lote of lotesEst) {
        const canas = await cañaveralService.getCañaverales(uid, prodId, est.id, lote.id);
        const resumen = calcularResumenSuperficie(lote.superficieTotalHa, canas);
        lotes.push({
          ...lote,
          estNombre: est.nombre,
          plantadoHa: resumen.plantadoHa,
          libreHa: resumen.libreHa,
          cantidadCañaverales: canas.length,
        });
        for (const c of canas) {
          cañaverales.push({
            ...c,
            estId: est.id,
            loteId: lote.id,
            estNombre: est.nombre,
            loteNombre: lote.nombre,
          });
        }
      }
    }

    lotes.sort((a, b) => a.nombre.localeCompare(b.nombre));
    cañaverales.sort((a, b) => a.nombre.localeCompare(b.nombre));
    return { establecimientos, lotes, cañaverales };
  },

  getLotesConEstablecimiento: async (
    uid: string,
    prodId: string
  ): Promise<LoteConEstablecimiento[]> => {
    const arbol = await estructuraService.cargarArbol(uid, prodId);
    return arbol.lotes;
  },

  getCañaveralesConContexto: async (
    uid: string,
    prodId: string
  ): Promise<CañaveralConContexto[]> => {
    const arbol = await estructuraService.cargarArbol(uid, prodId);
    return arbol.cañaverales;
  },

  getResumen: async (uid: string, prodId: string) => {
    const arbol = await estructuraService.cargarArbol(uid, prodId);
    return {
      establecimientos: arbol.establecimientos.length,
      lotes: arbol.lotes.length,
      cañaverales: arbol.cañaverales.length,
      superficieTotal: arbol.lotes.reduce((s, l) => s + l.superficieTotalHa, 0),
    };
  },
};