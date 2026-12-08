import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import {
  edadANumero,
  edadDesdeCiclosEfectivos,
  EDAD_CAÑAVERAL_LABELS,
  periodoZafraEsperado,
  resolverCiclosPrevios,
  validarCoherenciaEdad,
} from '../lib/edadCañaveral';
import { mensajes } from '../lib/mensajes';
import { paths } from '../lib/firestorePaths';
import { EdadCañaveral, Zafra } from '../types';
import { cañaveralService } from './cañaveralService';
import { estructuraService, CañaveralConContexto } from './estructuraService';
import { db } from './firebase';

export interface ZafraConContexto extends Zafra {
  prodId: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
  cañaveralNombre: string;
  estNombre: string;
  loteNombre: string;
  superficieHa: number;
  variedad: string;
  edad: EdadCañaveral;
  fechaPlantacion: Timestamp;
}

export interface CañaveralPendienteZafra {
  estId: string;
  loteId: string;
  cañaveralId: string;
  cañaveralNombre: string;
  loteNombre: string;
  tieneZafraAbierta: boolean;
}

export interface RendimientoZafra {
  tch: number;
  toneladas: number;
  bolsas: number;
  /** ARS por bolsa 50 kg. Opcional si economía OFF (se guarda 0). */
  precioBolsa: number;
}

/** Contexto económico opcional al cerrar (motor CanaROI). */
export interface CierreEconomicoContext {
  economiaHabilitada: boolean;
  /** Margen neto USD/ha calculado con CanaROI (si economía ON). */
  margenNetoHa?: number;
  /** Amortización en USD asignada a esta zafra. */
  costoAmortizacionUsd?: number;
  costoTareasUsd?: number;
  costoTotalUsd?: number;
}

export function getZafraPeriodo(zafra: Zafra): string {
  return zafra.periodo ?? zafra.campaña ?? '';
}

const zafrasInflight = new Map<string, Promise<ZafraConContexto[]>>();

function cargarTodasLasZafras(uid: string, prodId: string): Promise<ZafraConContexto[]> {
  const key = `${uid}/${prodId}`;
  const enCurso = zafrasInflight.get(key);
  if (enCurso) return enCurso;
  const pendiente = (async () => {
    const { cañaverales } = await estructuraService.cargarArbol(uid, prodId);
    return zafraService.zafrasDeCañaverales(uid, prodId, cañaverales);
  })().finally(() => {
    zafrasInflight.delete(key);
  });
  zafrasInflight.set(key, pendiente);
  return pendiente;
}

export const zafraService = {
  contarZafrasCerradas: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string
  ): Promise<number> => {
    const zafrias = await zafraService.getZafrias(uid, prodId, estId, loteId, cañaveralId);
    return zafrias.filter((z) => z.estado === 'CERRADA').length;
  },

  createZafra: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    periodo: string
  ): Promise<Zafra> => {
    const cañaveral = await cañaveralService.getCañaveral(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId
    );
    if (!cañaveral) throw new Error(mensajes.negocio.cañaveralNoEncontrado);

    const existentes = await zafraService.getZafrias(uid, prodId, estId, loteId, cañaveralId);
    if (existentes.some((z) => getZafraPeriodo(z) === periodo)) {
      throw new Error(mensajes.negocio.zafraPeriodoDuplicado(periodo));
    }
    if (existentes.some((z) => z.estado === 'ABIERTA')) {
      throw new Error(mensajes.negocio.zafraAbiertaBloquea);
    }

    const cerradas = existentes.filter((z) => z.estado === 'CERRADA').length;
    const ciclosPrevios = resolverCiclosPrevios(cañaveral, cerradas);
    const edadEsperada = edadDesdeCiclosEfectivos(ciclosPrevios, cerradas);
    if (cañaveral.edad !== edadEsperada) {
      throw new Error(
        mensajes.negocio.edadDesincronizada(
          EDAD_CAÑAVERAL_LABELS[edadEsperada],
          EDAD_CAÑAVERAL_LABELS[cañaveral.edad]
        )
      );
    }

    const periodoEsperado = periodoZafraEsperado(
      cañaveral.fechaPlantacion.toDate(),
      ciclosPrevios + cerradas
    );
    if (periodo !== periodoEsperado) {
      throw new Error(mensajes.negocio.zafraPeriodoIncorrecto(periodoEsperado, periodo));
    }

    const errorEdad = validarCoherenciaEdad({
      fechaPlantacion: cañaveral.fechaPlantacion.toDate(),
      edad: cañaveral.edad,
      ciclosPrevios,
      cerradasEnApp: cerradas,
      periodoReferencia: periodo,
      fechaDescepe: cañaveral.fechaDescepe?.toDate() ?? null,
    });
    if (errorEdad) throw new Error(errorEdad);

    const zafraId = uuidv4();
    const zafra: Zafra = {
      id: zafraId,
      cañaveralId,
      periodo,
      estado: 'ABIERTA',
      costoTareasUsd: 0,
      costoAmortizacionUsd: 0,
      costoTotalUsd: 0,
      createdAt: Timestamp.now(),
    };

    await setDoc(
      doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, zafraId)),
      zafra
    );
    return zafra;
  },

  getZafrias: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string
  ): Promise<Zafra[]> => {
    const snapshot = await getDocs(
      collection(db, paths.zafrias(uid, prodId, estId, loteId, cañaveralId))
    );
    return snapshot.docs.map((d) => d.data() as Zafra);
  },

  getZafra: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ): Promise<Zafra | null> => {
    const docSnap = await getDoc(
      doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, zafraId))
    );
    if (!docSnap.exists()) return null;
    return docSnap.data() as Zafra;
  },

  cerrarZafra: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    rendimiento: RendimientoZafra,
    superficieHa: number,
    economico?: CierreEconomicoContext
  ): Promise<void> => {
    const zafra = await zafraService.getZafra(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId,
      zafraId
    );
    if (!zafra) throw new Error(mensajes.negocio.zafraNoEncontrada);

    const cañaveral = await cañaveralService.getCañaveral(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId
    );
    const economiaOn = economico?.economiaHabilitada !== false;
    const costoPlantacion = cañaveral?.costoPlantacionUsd ?? 0;
    const costoTareasUsd =
      economico?.costoTareasUsd ?? zafra.costoTareasUsd ?? zafra.costoTotalUsd ?? 0;

    const cierrePayload: Record<string, unknown> = {
      estado: 'CERRADA',
      tch: rendimiento.tch,
      toneladas: rendimiento.toneladas,
      bolsas: rendimiento.bolsas,
      closedAt: Timestamp.now(),
    };

    if (economiaOn) {
      cierrePayload.precioBolsa = rendimiento.precioBolsa;
      cierrePayload.costoTareasUsd = costoTareasUsd;
      if (economico?.costoAmortizacionUsd != null) {
        cierrePayload.costoAmortizacionUsd = economico.costoAmortizacionUsd;
      }
      if (economico?.costoTotalUsd != null) {
        cierrePayload.costoTotalUsd = economico.costoTotalUsd;
      }
      if (economico?.margenNetoHa != null) {
        cierrePayload.margenNetoHa = economico.margenNetoHa;
      }
    }

    await updateDoc(
      doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, zafraId)),
      cierrePayload
    );

    // Recalcular amortización solo con economía ON y sin margen ya provisto por CanaROI
    if (economiaOn && economico?.margenNetoHa == null) {
      await zafraService.recalcularAmortizacion(
        uid,
        prodId,
        estId,
        loteId,
        cañaveralId,
        costoPlantacion
      );

      const zafraCerrada = await zafraService.getZafra(
        uid,
        prodId,
        estId,
        loteId,
        cañaveralId,
        zafraId
      );
      const costoTotalUsd = zafraCerrada?.costoTotalUsd ?? costoTareasUsd;
      // Fallback legacy: ingreso en unidades de precio bolsa vs costos USD (solo si no vino CanaROI)
      const ingreso = rendimiento.bolsas * rendimiento.precioBolsa;
      const margenNetoHa =
        superficieHa > 0 ? (ingreso - costoTotalUsd) / superficieHa : 0;

      await updateDoc(
        doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, zafraId)),
        { margenNetoHa }
      );
    }

    if (cañaveral) {
      const cerradas = await zafraService.contarZafrasCerradas(
        uid,
        prodId,
        estId,
        loteId,
        cañaveralId
      );
      // ciclosPrevios se resuelve con la edad ANTES del avance (cerradas ya incluye esta zafra)
      const ciclosPrevios = resolverCiclosPrevios(
        { edad: cañaveral.edad, ciclosPrevios: cañaveral.ciclosPrevios },
        Math.max(0, cerradas - 1)
      );
      const nuevaEdad = edadDesdeCiclosEfectivos(ciclosPrevios, cerradas);

      const errorEdad = validarCoherenciaEdad({
        fechaPlantacion: cañaveral.fechaPlantacion.toDate(),
        edad: nuevaEdad,
        ciclosPrevios,
        cerradasEnApp: cerradas,
        fechaDescepe: cañaveral.fechaDescepe?.toDate() ?? null,
      });
      if (errorEdad) throw new Error(errorEdad);

      if (edadANumero(nuevaEdad) !== ciclosPrevios + cerradas) {
        throw new Error(
          mensajes.negocio.edadDesincronizada(
            EDAD_CAÑAVERAL_LABELS[edadDesdeCiclosEfectivos(ciclosPrevios, cerradas)],
            EDAD_CAÑAVERAL_LABELS[nuevaEdad]
          )
        );
      }

      await setDoc(
        doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
        { edad: nuevaEdad, ciclosPrevios },
        { merge: true }
      );
    }
  },

  recalcularAmortizacion: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    costoPlantacion: number
  ): Promise<void> => {
    const zafrias = await zafraService.getZafrias(uid, prodId, estId, loteId, cañaveralId);
    const cerradas = zafrias.filter((z) => z.estado === 'CERRADA');
    const count = cerradas.length;
    if (count === 0) return;

    const amortizacion = costoPlantacion / count;

    await Promise.all(
      cerradas.map((z) => {
        const costoTareas = z.costoTareasUsd ?? z.costoTotalUsd ?? 0;
        return updateDoc(
          doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, z.id)),
          {
            costoAmortizacionUsd: amortizacion,
            costoTotalUsd: costoTareas + amortizacion,
          }
        );
      })
    );
  },

  getZafrasAbiertas: async (uid: string, prodId: string): Promise<ZafraConContexto[]> => {
    const todas = await cargarTodasLasZafras(uid, prodId);
    return todas.filter((z) => z.estado === 'ABIERTA');
  },

  getTodasLasZafras: async (uid: string, prodId: string): Promise<ZafraConContexto[]> => {
    return cargarTodasLasZafras(uid, prodId);
  },

  contextoDesdeCañaveral: (
    prodId: string,
    cañaveral: CañaveralConContexto,
    zafra: Zafra
  ): ZafraConContexto => ({
    ...zafra,
    prodId,
    estId: cañaveral.estId,
    loteId: cañaveral.loteId,
    cañaveralId: cañaveral.id,
    cañaveralNombre: cañaveral.nombre,
    estNombre: cañaveral.estNombre,
    loteNombre: cañaveral.loteNombre,
    superficieHa: cañaveral.superficieHa,
    variedad: cañaveral.variedad,
    edad: cañaveral.edad,
    fechaPlantacion: cañaveral.fechaPlantacion,
  }),

  zafrasDeCañaverales: async (
    uid: string,
    prodId: string,
    cañaverales: CañaveralConContexto[],
    filtro?: (zafra: Zafra) => boolean
  ): Promise<ZafraConContexto[]> => {
    const listas = await Promise.all(
      cañaverales.map(async (cañaveral) => {
        const zafrias = await zafraService.getZafrias(
          uid,
          prodId,
          cañaveral.estId,
          cañaveral.loteId,
          cañaveral.id
        );
        return zafrias
          .filter((zafra) => !filtro || filtro(zafra))
          .map((zafra) => zafraService.contextoDesdeCañaveral(prodId, cañaveral, zafra));
      })
    );
    return listas.flat();
  },

  getCañaveralesPendientesPeriodo: async (
    uid: string,
    prodId: string,
    periodo: string
  ): Promise<CañaveralPendienteZafra[]> => {
    const [{ cañaverales }, zafras] = await Promise.all([
      estructuraService.cargarArbol(uid, prodId),
      cargarTodasLasZafras(uid, prodId),
    ]);
    const porCañaveral = new Map<string, ZafraConContexto[]>();
    for (const zafra of zafras) {
      const key = `${zafra.estId}/${zafra.loteId}/${zafra.cañaveralId}`;
      const grupo = porCañaveral.get(key) ?? [];
      grupo.push(zafra);
      porCañaveral.set(key, grupo);
    }

    const pendientes: CañaveralPendienteZafra[] = [];
    for (const cañaveral of cañaverales) {
      const zafrias =
        porCañaveral.get(`${cañaveral.estId}/${cañaveral.loteId}/${cañaveral.id}`) ?? [];
      const tienePeriodo = zafrias.some((z) => getZafraPeriodo(z) === periodo);
      if (!tienePeriodo) {
        pendientes.push({
          estId: cañaveral.estId,
          loteId: cañaveral.loteId,
          cañaveralId: cañaveral.id,
          cañaveralNombre: cañaveral.nombre,
          loteNombre: cañaveral.loteNombre,
          tieneZafraAbierta: zafrias.some((z) => z.estado === 'ABIERTA'),
        });
      }
    }

    return pendientes;
  },

  iterarZafras: async (
    uid: string,
    prodId: string,
    filtro?: (zafra: Zafra) => boolean
  ): Promise<ZafraConContexto[]> => {
    const todas = await cargarTodasLasZafras(uid, prodId);
    return filtro ? todas.filter(filtro) : todas;
  },

  agregarCostosDesdeTareas: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    costoTareas: number
  ): Promise<void> => {
    const zafra = await zafraService.getZafra(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId,
      zafraId
    );
    const amortizacion = zafra?.costoAmortizacionUsd ?? 0;
    await updateDoc(
      doc(db, paths.zafra(uid, prodId, estId, loteId, cañaveralId, zafraId)),
      {
        costoTareasUsd: costoTareas,
        costoTotalUsd: costoTareas + amortizacion,
      }
    );
  },
};