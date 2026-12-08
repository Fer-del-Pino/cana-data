import { collection, doc, getDoc, getDocs, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import {
  ciclosEfectivos,
  ciclosPreviosDesdePlantacion,
  edadANumero,
  edadDesdeCiclosEfectivos,
  periodoZafraEsperado,
  resolverCiclosPrevios,
  validarCoherenciaEdad,
} from '../lib/edadCañaveral';
import { mensajes } from '../lib/mensajes';
import { paths } from '../lib/firestorePaths';
import {
  camposEliminacion,
  camposRestauracion,
  esActivo,
  MetaUsuarioAccion,
} from '../lib/softDelete';
import { poligonoFromFirestore, poligonoToFirestore } from '../lib/poligonoFirestore';
import { CañaveralMVP, EdadCañaveral } from '../types';
import { auditoriaService } from './auditoriaService';
import { db } from './firebase';
import { loteService } from './loteService';

const esCañaveralActivo = (c: Pick<CañaveralMVP, 'activo' | 'eliminado'>): boolean =>
  c.activo !== false && c.eliminado !== true;

const normalizeCañaveral = (data: CañaveralMVP): CañaveralMVP => ({
  ...data,
  activo: data.activo !== false,
  poligono: poligonoFromFirestore(data.poligono as Parameters<typeof poligonoFromFirestore>[0]),
});

const prepareCañaveralForFirestore = (cañaveral: CañaveralMVP): Record<string, unknown> => {
  const { poligono, ...rest } = cañaveral;
  return {
    ...rest,
    ...(poligono ? { poligono: poligonoToFirestore(poligono) } : {}),
  };
};

const prepareCañaveralUpdates = (data: Partial<CañaveralMVP>): Record<string, unknown> => {
  const { poligono, ...rest } = data;
  const updates: Record<string, unknown> = { ...rest };
  if (poligono !== undefined) {
    updates.poligono = poligono ? poligonoToFirestore(poligono) : null;
  }
  return updates;
};

/** Cuenta zafras en el cañaveral sin importar zafraService (evita ciclo de deps). */
async function contarZafrasEnApp(
  uid: string,
  prodId: string,
  estId: string,
  loteId: string,
  cañaveralId: string
): Promise<{ total: number; cerradas: number }> {
  const snapshot = await getDocs(
    collection(db, paths.zafrias(uid, prodId, estId, loteId, cañaveralId))
  );
  let cerradas = 0;
  for (const d of snapshot.docs) {
    if ((d.data() as { estado?: string }).estado === 'CERRADA') cerradas++;
  }
  return { total: snapshot.size, cerradas };
}

export const cañaveralService = {
  validarEdadYPlantacion: (
    fechaPlantacion: Date,
    edad: EdadCañaveral,
    ciclosPrevios: number,
    cerradasEnApp: number = 0,
    opts?: {
      periodoReferencia?: string;
      exigirCoherenciaPlantacion?: boolean;
      fechaDescepe?: Date | null;
    }
  ): void => {
    const error = validarCoherenciaEdad({
      fechaPlantacion,
      edad,
      ciclosPrevios,
      cerradasEnApp,
      periodoReferencia: opts?.periodoReferencia,
      exigirCoherenciaPlantacion: opts?.exigirCoherenciaPlantacion,
      fechaDescepe: opts?.fechaDescepe ?? null,
    });
    if (error) throw new Error(error);
  },

  /** Edad desde ciclos previos (+ cerradas en app, default 0). */
  edadOperativa: (ciclosPrevios: number, cerradasEnApp: number = 0): EdadCañaveral =>
    edadDesdeCiclosEfectivos(ciclosPrevios, cerradasEnApp),

  resolverCiclosPrevios: (
    cañaveral: Pick<CañaveralMVP, 'edad' | 'ciclosPrevios'>,
    cerradasEnApp: number
  ): number => resolverCiclosPrevios(cañaveral, cerradasEnApp),

  ciclosEfectivosDe: (
    cañaveral: Pick<CañaveralMVP, 'edad' | 'ciclosPrevios'>,
    cerradasEnApp: number
  ): number => {
    const previos = resolverCiclosPrevios(cañaveral, cerradasEnApp);
    return ciclosEfectivos(previos, cerradasEnApp);
  },

  periodoZafraAAbrir: (
    cañaveral: Pick<CañaveralMVP, 'fechaPlantacion' | 'edad' | 'ciclosPrevios'>,
    cerradasEnApp: number
  ): string => {
    const efectivos = cañaveralService.ciclosEfectivosDe(cañaveral, cerradasEnApp);
    return periodoZafraEsperado(cañaveral.fechaPlantacion.toDate(), efectivos);
  },

  necesitaSincronizarEdad: (
    cañaveral: Pick<CañaveralMVP, 'edad' | 'ciclosPrevios'>,
    cerradasEnApp: number
  ): boolean => {
    const efectivos = cañaveralService.ciclosEfectivosDe(cañaveral, cerradasEnApp);
    return edadANumero(cañaveral.edad) !== efectivos;
  },

  repararEdadDesdeZafras: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    cerradasEnApp: number
  ): Promise<EdadCañaveral> => {
    const cañaveral = await cañaveralService.getCañaveral(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId
    );
    if (!cañaveral) throw new Error(mensajes.negocio.cañaveralNoEncontrado);

    const ciclosPrevios = resolverCiclosPrevios(cañaveral, cerradasEnApp);
    const edadCorrecta = edadDesdeCiclosEfectivos(ciclosPrevios, cerradasEnApp);

    cañaveralService.validarEdadYPlantacion(
      cañaveral.fechaPlantacion.toDate(),
      edadCorrecta,
      ciclosPrevios,
      cerradasEnApp,
      { fechaDescepe: cañaveral.fechaDescepe?.toDate() ?? null }
    );

    await setDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      { edad: edadCorrecta, ciclosPrevios },
      { merge: true }
    );
    return edadCorrecta;
  },

  /** Solo invocado al cerrar una zafra (edad avanza automáticamente) */
  sincronizarEdad: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    edad: EdadCañaveral
  ): Promise<void> => {
    await setDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      { edad },
      { merge: true }
    );
  },

  getSuperficieOcupada: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    excludeCañaveralId?: string
  ): Promise<number> => {
    const cañaverales = await cañaveralService.getCañaverales(uid, prodId, estId, loteId);
    return cañaverales
      .filter((c) => c.id !== excludeCañaveralId && esCañaveralActivo(c))
      .reduce((sum, c) => sum + c.superficieHa, 0);
  },

  validateSuperficie: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    superficieNueva: number,
    excludeCañaveralId?: string
  ): Promise<void> => {
    const lote = await loteService.getLote(uid, prodId, estId, loteId);
    if (!lote) throw new Error(mensajes.negocio.loteNoEncontrado);

    const ocupada = await cañaveralService.getSuperficieOcupada(
      uid,
      prodId,
      estId,
      loteId,
      excludeCañaveralId
    );

    if (ocupada + superficieNueva > lote.superficieTotalHa + 0.001) {
      throw new Error(
        mensajes.negocio.superficieExcedeLote(ocupada + superficieNueva, lote.superficieTotalHa)
      );
    }
  },

  createCañaveral: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    data: Omit<
      CañaveralMVP,
      'id' | 'loteId' | 'createdAt' | 'costoPlantacionUsd' | 'edad' | 'ciclosPrevios'
    > & {
      fechaPlantacion: Timestamp;
      fechaDescepe?: Timestamp | null;
      /** Alias: ciclos previos a Cana-Data (si se omite, se calcula desde la plantación) */
      zafrasCerradasInicial?: number;
      ciclosPrevios?: number;
    },
    usuario?: MetaUsuarioAccion
  ): Promise<CañaveralMVP> => {
    await cañaveralService.validateSuperficie(uid, prodId, estId, loteId, data.superficieHa);

    const fechaPlantacion = data.fechaPlantacion.toDate();
    const ciclosPrevios =
      data.ciclosPrevios ??
      data.zafrasCerradasInicial ??
      ciclosPreviosDesdePlantacion(fechaPlantacion);
    const cerradasEnApp = 0;
    const edad = edadDesdeCiclosEfectivos(ciclosPrevios, cerradasEnApp);

    cañaveralService.validarEdadYPlantacion(
      fechaPlantacion,
      edad,
      ciclosPrevios,
      cerradasEnApp,
      {
        exigirCoherenciaPlantacion: true,
        fechaDescepe: data.fechaDescepe?.toDate() ?? null,
      }
    );

    const {
      zafrasCerradasInicial: _z,
      ciclosPrevios: _c,
      ...rest
    } = data;

    const cañaveralId = uuidv4();
    const cañaveral: CañaveralMVP = {
      ...rest,
      edad,
      ciclosPrevios,
      eliminado: false,
      activo: data.fechaDescepe ? false : true,
      id: cañaveralId,
      loteId,
      costoPlantacionUsd: 0,
      createdAt: Timestamp.now(),
    };

    await setDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      prepareCañaveralForFirestore(cañaveral)
    );
    await loteService.setDisponibilidad(uid, prodId, estId, loteId, false);

    if (usuario) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'CAÑAVERAL',
          accion: 'CREACION',
          entidadId: cañaveralId,
          entidadNombre: cañaveral.nombre,
          estId,
          loteId,
          cañaveralId,
          detalle: `Cañaveral creado · ${cañaveral.superficieHa} ha · ${cañaveral.variedad}`,
        },
        usuario
      );
    }

    return cañaveral;
  },

  updateCañaveral: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    data: Partial<CañaveralMVP>,
    usuario?: MetaUsuarioAccion
  ): Promise<void> => {
    if (data.superficieHa != null) {
      await cañaveralService.validateSuperficie(
        uid,
        prodId,
        estId,
        loteId,
        data.superficieHa,
        cañaveralId
      );
    }

    if (data.edad !== undefined) {
      throw new Error(mensajes.negocio.edadNoEditable);
    }

    const existente = await cañaveralService.getCañaveral(
      uid,
      prodId,
      estId,
      loteId,
      cañaveralId,
      { incluirEliminados: true }
    );
    if (!existente) throw new Error(mensajes.negocio.cañaveralNoEncontrado);

    if ('edad' in data) {
      delete data.edad;
    }

    const payload: Partial<CañaveralMVP> = { ...data };

    if (data.fechaPlantacion !== undefined) {
      const { total } = await contarZafrasEnApp(uid, prodId, estId, loteId, cañaveralId);
      if (total > 0) {
        throw new Error(mensajes.negocio.plantacionNoEditableConZafras);
      }
      const fechaNueva = data.fechaPlantacion.toDate();
      const ciclosPrevios = ciclosPreviosDesdePlantacion(fechaNueva);
      const edad = edadDesdeCiclosEfectivos(ciclosPrevios, 0);
      cañaveralService.validarEdadYPlantacion(fechaNueva, edad, ciclosPrevios, 0, {
        exigirCoherenciaPlantacion: true,
        fechaDescepe:
          (data.fechaDescepe !== undefined
            ? data.fechaDescepe?.toDate()
            : existente.fechaDescepe?.toDate()) ?? null,
      });
      payload.ciclosPrevios = ciclosPrevios;
      payload.edad = edad;
    }

    if (data.fechaDescepe !== undefined) {
      payload.activo = data.fechaDescepe == null;
    }

    // Edad solo se escribe al recalcular por plantación
    if (data.fechaPlantacion === undefined) {
      delete payload.edad;
    }

    await setDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      prepareCañaveralUpdates(payload),
      { merge: true }
    );

    if (usuario) {
      const cambios: string[] = [];
      if (data.nombre != null && data.nombre !== existente.nombre) {
        cambios.push(`nombre: ${existente.nombre} → ${data.nombre}`);
      }
      if (data.superficieHa != null && data.superficieHa !== existente.superficieHa) {
        cambios.push(`superficie: ${existente.superficieHa} → ${data.superficieHa} ha`);
      }
      if (data.variedad != null && data.variedad !== existente.variedad) {
        cambios.push(`variedad: ${existente.variedad} → ${data.variedad}`);
      }
      if (data.fechaPlantacion != null) {
        cambios.push('fecha de plantación actualizada (edad recalculada)');
      }
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'CAÑAVERAL',
          accion: 'EDICION',
          entidadId: cañaveralId,
          entidadNombre: data.nombre ?? existente.nombre,
          estId,
          loteId,
          cañaveralId,
          detalle: cambios.length > 0 ? cambios.join(' · ') : 'Datos del cañaveral actualizados',
        },
        usuario
      );
    }
  },

  getCañaverales: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<CañaveralMVP[]> => {
    const snapshot = await getDocs(
      collection(db, paths.cañaverales(uid, prodId, estId, loteId))
    );
    const all = snapshot.docs.map((d) => normalizeCañaveral(d.data() as CañaveralMVP));
    if (opts?.incluirEliminados) return all;
    return all.filter((c) => esActivo(c));
  },

  getCañaveral: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<CañaveralMVP | null> => {
    const docSnap = await getDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId))
    );
    if (!docSnap.exists()) return null;
    const data = normalizeCañaveral(docSnap.data() as CañaveralMVP);
    if (!opts?.incluirEliminados && !esActivo(data)) return null;
    return data;
  },

  softDelete: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const c = await cañaveralService.getCañaveral(uid, prodId, estId, loteId, cañaveralId, {
      incluirEliminados: true,
    });
    if (!c) throw new Error(mensajes.negocio.cañaveralNoEncontrado);
    if (c.eliminado) return;

    await updateDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      camposEliminacion(usuario)
    );

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'CAÑAVERAL',
          accion: 'ELIMINACION',
          entidadId: cañaveralId,
          entidadNombre: c.nombre,
          estId,
          loteId,
          cañaveralId,
          detalle: 'Movido a papelera',
        },
        usuario
      );
    }
  },

  restaurar: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const c = await cañaveralService.getCañaveral(uid, prodId, estId, loteId, cañaveralId, {
      incluirEliminados: true,
    });
    if (!c) throw new Error(mensajes.negocio.cañaveralNoEncontrado);

    await updateDoc(
      doc(db, paths.cañaveral(uid, prodId, estId, loteId, cañaveralId)),
      camposRestauracion()
    );

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'CAÑAVERAL',
          accion: 'RESTAURACION',
          entidadId: cañaveralId,
          entidadNombre: c.nombre,
          estId,
          loteId,
          cañaveralId,
          detalle: 'Restaurado desde papelera',
        },
        usuario
      );
    }
  },
};
