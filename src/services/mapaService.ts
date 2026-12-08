import { rutas } from '../lib/rutas';
import { CapaMapa } from '../components/MapaPoligono';
import { ArbolEstructura, estructuraService } from './estructuraService';

export interface DatosMapaEmpresa {
  capas: CapaMapa[];
  sinPoligono: {
    establecimientos: number;
    lotes: number;
    cañaverales: number;
  };
  totalCapas: number;
}

/** Arma todas las capas. El filtrado por tipo se hace en pantalla, sin volver a leer Firestore. */
export function capasDesdeArbol(prodId: string, arbol: ArbolEstructura): DatosMapaEmpresa {
  const capas: CapaMapa[] = [];
  let sinEst = 0;
  let sinLotes = 0;
  let sinCanas = 0;

  for (const est of arbol.establecimientos) {
    if (est.poligono) {
      capas.push({
        id: `est-${est.id}`,
        tipo: 'ESTABLECIMIENTO',
        nombre: est.nombre,
        subtitulo: est.zona,
        poligono: est.poligono,
        to: rutas.establecimientoEstructura(prodId, est.id),
      });
    } else {
      sinEst++;
    }
  }

  for (const lote of arbol.lotes) {
    if (lote.poligono) {
      capas.push({
        id: `lote-${lote.id}`,
        tipo: 'LOTE',
        nombre: lote.nombre,
        subtitulo: `${lote.estNombre} · ${lote.superficieTotalHa} ha`,
        poligono: lote.poligono,
        to: rutas.lote(prodId, lote.establecimientoId, lote.id),
      });
    } else {
      sinLotes++;
    }
  }

  for (const c of arbol.cañaverales) {
    if (c.poligono) {
      capas.push({
        id: `cana-${c.id}`,
        tipo: 'CAÑAVERAL',
        nombre: c.nombre,
        subtitulo: `${c.loteNombre} · ${c.variedad} · ${c.superficieHa} ha`,
        poligono: c.poligono,
        to: rutas.cañaveral(prodId, c.estId, c.loteId, c.id),
      });
    } else {
      sinCanas++;
    }
  }

  return {
    capas,
    sinPoligono: {
      establecimientos: sinEst,
      lotes: sinLotes,
      cañaverales: sinCanas,
    },
    totalCapas: capas.length,
  };
}

export const mapaService = {
  getCapasEmpresa: async (uid: string, prodId: string): Promise<DatosMapaEmpresa> => {
    const arbol = await estructuraService.cargarArbol(uid, prodId);
    return capasDesdeArbol(prodId, arbol);
  },
};
