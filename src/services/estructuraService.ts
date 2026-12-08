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

const arbolInflight = new Map<string, Promise<ArbolEstructura>>();

async function leerArbol(uid: string, prodId: string): Promise<ArbolEstructura> {
  const establecimientos = await establecimientoService.getEstablecimientos(uid, prodId);
  const porEstablecimiento = await Promise.all(
    establecimientos.map(async (est) => {
      const lotesEst = await loteService.getLotesByEstablecimiento(uid, prodId, est.id);
      return Promise.all(
        lotesEst.map(async (lote) => {
          const canas = await cañaveralService.getCañaverales(uid, prodId, est.id, lote.id);
          const resumen = calcularResumenSuperficie(lote.superficieTotalHa, canas);
          const loteConEst: LoteConEstablecimiento = {
            ...lote,
            estNombre: est.nombre,
            plantadoHa: resumen.plantadoHa,
            libreHa: resumen.libreHa,
            cantidadCañaverales: canas.length,
          };
          const canasContexto: CañaveralConContexto[] = canas.map((c) => ({
            ...c,
            estId: est.id,
            loteId: lote.id,
            estNombre: est.nombre,
            loteNombre: lote.nombre,
          }));
          return { lote: loteConEst, cañaverales: canasContexto };
        })
      );
    })
  );

  const lotes = porEstablecimiento.flat().map((item) => item.lote);
  const cañaverales = porEstablecimiento.flat().flatMap((item) => item.cañaverales);
  lotes.sort((a, b) => a.nombre.localeCompare(b.nombre));
  cañaverales.sort((a, b) => a.nombre.localeCompare(b.nombre));
  return { establecimientos, lotes, cañaverales };
}

export const estructuraService = {
  cargarArbol: (uid: string, prodId: string): Promise<ArbolEstructura> => {
    const key = `${uid}/${prodId}`;
    const enCurso = arbolInflight.get(key);
    if (enCurso) return enCurso;
    const pendiente = leerArbol(uid, prodId).finally(() => {
      arbolInflight.delete(key);
    });
    arbolInflight.set(key, pendiente);
    return pendiente;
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