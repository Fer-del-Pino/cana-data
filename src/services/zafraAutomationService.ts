import {
  fechaAperturaCumplida,
  getGestionZafra,
  GESTION_ZAFRA_DEFAULT,
  hoyISO,
} from '../lib/gestionZafra';
import { GestionZafraConfig } from '../types';
import { cañaveralService } from './cañaveralService';
import { estructuraService } from './estructuraService';
import { productorService } from './productorService';
import { CierreEconomicoContext, getZafraPeriodo, RendimientoZafra, zafraService } from './zafraService';

export interface ResultadoCierreAutomatico {
  nuevaZafraId?: string;
  abrioSiguiente: boolean;
}

export interface ResultadoAperturaPorFecha {
  abiertas: number;
  omitidas: number;
}

export const zafraAutomationService = {
  cerrarConRendimiento: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    rendimiento: RendimientoZafra,
    config?: GestionZafraConfig,
    economico?: CierreEconomicoContext
  ): Promise<ResultadoCierreAutomatico> => {
    const cañaveral = await cañaveralService.getCañaveral(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId
    );
    if (!cañaveral) throw new Error('Cañaveral no encontrado.');

    const cfg = config ?? GESTION_ZAFRA_DEFAULT;

    await zafraService.cerrarZafra(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId,
      zafraId,
      rendimiento,
      cañaveral.superficieHa,
      economico
    );

    const abrirSiguiente = cfg.abrirSiguienteAutomatico !== false;
    if (!abrirSiguiente) {
      return { abrioSiguiente: false };
    }

    const cerradas = await zafraService.contarZafrasCerradas(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId
    );
    // Releer cañaveral: la edad/ciclosPrevios pueden haber avanzado al cerrar
    const actualizado =
      (await cañaveralService.getCañaveral(uid, prodId, estId, loteId, cañaveralId)) ??
      cañaveral;
    const periodo = cañaveralService.periodoZafraAAbrir(actualizado, cerradas);
    const nueva = await zafraService.createZafra(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId,
      periodo
    );

    return { nuevaZafraId: nueva.id, abrioSiguiente: true };
  },

  ejecutarAperturaPorFecha: async (
    uid: string,
    prodId: string
  ): Promise<ResultadoAperturaPorFecha | null> => {
    const productor = await productorService.getProductor(uid, prodId);
    const config = getGestionZafra(productor);

    if (config.modo !== 'POR_FECHA_FIJA') return null;

    const mes = config.mesApertura ?? 9;
    const dia = config.diaApertura ?? 1;
    const hoy = hoyISO();

    if (!fechaAperturaCumplida(mes, dia)) return null;
    if (config.ultimaAperturaAutomatica === hoy) return null;

    const sessionKey = `cana-data-apertura-${prodId}-${hoy}`;
    if (sessionStorage.getItem(sessionKey)) return null;

    let abiertas = 0;
    let omitidas = 0;

    const { cañaverales } = await estructuraService.cargarArbol(uid, prodId);
    const activos = cañaverales.filter((cañaveral) => cañaveral.activo !== false);
    const evaluaciones = await Promise.all(
      activos.map(async (cañaveral) => ({
        cañaveral,
        zafrias: await zafraService.getZafrias(
          uid,
          prodId,
          cañaveral.estId,
          cañaveral.loteId,
          cañaveral.id
        ),
      }))
    );
    const resultados = await Promise.all(
      evaluaciones.map(async ({ cañaveral, zafrias }) => {
        if (zafrias.some((z) => z.estado === 'ABIERTA')) return 'omitida' as const;
        const cerradas = zafrias.filter((z) => z.estado === 'CERRADA').length;
        const periodo = cañaveralService.periodoZafraAAbrir(cañaveral, cerradas);
        if (zafrias.some((z) => getZafraPeriodo(z) === periodo)) return 'omitida' as const;
        try {
          await zafraService.createZafra(
            uid,
            prodId,
            cañaveral.estId,
            cañaveral.loteId,
            cañaveral.id,
            periodo
          );
          return 'abierta' as const;
        } catch {
          return 'omitida' as const;
        }
      })
    );
    abiertas = resultados.filter((r) => r === 'abierta').length;
    omitidas = resultados.filter((r) => r === 'omitida').length;

    await productorService.updateProductor(uid, prodId, {
      gestionZafra: { ...config, ultimaAperturaAutomatica: hoy },
    });
    sessionStorage.setItem(sessionKey, '1');

    return { abiertas, omitidas };
  },
};