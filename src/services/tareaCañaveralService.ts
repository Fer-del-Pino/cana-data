import { collection, doc, getDoc, getDocs, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { mensajes } from '../lib/mensajes';
import { v4 as uuidv4 } from 'uuid';
import { calcularCostoTarea } from '../lib/calcularCostoTarea';
import {
  detalleCambioEstado,
  describirCambiosTexto,
  entradaHistorial,
  MetaUsuarioTarea,
} from '../lib/historialTarea';
import { paths } from '../lib/firestorePaths';
import { EstadoTarea, InsumoTarea, TareaCañaveral, TipoTareaCañaveral } from '../types';
import { cañaveralService } from './cañaveralService';
import { db } from './firebase';

export interface TareaCañaveralPathParams {
  prodId: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
}

const tareaDoc = (uid: string, params: TareaCañaveralPathParams, tareaId: string) =>
  doc(
    db,
    paths.tareaCañaveral(
      uid,
      params.prodId,
      params.estId,
      params.loteId,
      params.cañaveralId,
      tareaId
    )
  );

const tareasCollection = (uid: string, params: TareaCañaveralPathParams) =>
  collection(
    db,
    paths.tareasCañaveral(
      uid,
      params.prodId,
      params.estId,
      params.loteId,
      params.cañaveralId
    )
  );

const normalizeTarea = (data: TareaCañaveral): TareaCañaveral => ({
  ...data,
  estado: data.estado ?? (data.fechaEjecucion ? 'LABOR_EJECUTADA' : 'EN_PLAN'),
  historial: data.historial ?? [],
});

/**
 * Inversión de implantación amortizable (CanaROI: costo total de plantación).
 * Suma TODAS las tareas de cañaveral (preparación de suelo, plantación, caña semilla,
 * surcado, etc.) — no las tareas de zafra/ciclo de cultivo.
 * Se recalcula al crear, editar o cambiar estado de cualquier tarea de cañaveral.
 */
const syncCostoPlantacion = async (
  uid: string,
  params: TareaCañaveralPathParams
): Promise<void> => {
  const tareas = await tareaCañaveralService.getTareas(uid, params);
  const total = tareas.reduce((s, t) => s + t.costoTotal, 0);
  await cañaveralService.updateCañaveral(
    uid,
    params.prodId,
    params.estId,
    params.loteId,
    params.cañaveralId,
    { costoPlantacionUsd: total }
  );
};

export const tareaCañaveralService = {
  createTarea: async (
    uid: string,
    params: TareaCañaveralPathParams,
    data: {
      tipo: TipoTareaCañaveral;
      nombre: string;
      superficieHa: number;
      insumos: InsumoTarea[];
      costoManoObraHa: number;
      costoMaquinariaHa: number;
      costoContratistaHa: number;
      fechaEjecucion?: Timestamp;
      notas?: string;
      estado?: EstadoTarea;
      detalleCreacion?: string;
    },
    usuario?: MetaUsuarioTarea
  ): Promise<TareaCañaveral> => {
    const tareaId = uuidv4();
    const now = Timestamp.now();
    const { insumos, costoTotal } = calcularCostoTarea(
      data.insumos,
      data.costoManoObraHa,
      data.costoMaquinariaHa,
      data.costoContratistaHa,
      data.superficieHa
    );

    const estado =
      data.estado ?? (data.fechaEjecucion ? 'LABOR_EJECUTADA' : 'EN_PLAN');

    const historial = usuario
      ? [
          entradaHistorial(
            usuario,
            'CREACION',
            data.detalleCreacion ?? `Tarea "${data.nombre}" creada manualmente.`
          ),
        ]
      : [];

    const tarea: TareaCañaveral = {
      id: tareaId,
      cañaveralId: params.cañaveralId,
      tipo: data.tipo,
      nombre: data.nombre,
      estado,
      superficieHa: data.superficieHa,
      insumos,
      costoManoObraHa: data.costoManoObraHa,
      costoMaquinariaHa: data.costoMaquinariaHa,
      costoContratistaHa: data.costoContratistaHa,
      costoTotal,
      ...(data.fechaEjecucion ? { fechaEjecucion: data.fechaEjecucion } : {}),
      notas: data.notas,
      historial,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(tareaDoc(uid, params, tareaId), tarea);
    await syncCostoPlantacion(uid, params);
    return tarea;
  },

  getTareas: async (
    uid: string,
    params: TareaCañaveralPathParams
  ): Promise<TareaCañaveral[]> => {
    const snapshot = await getDocs(tareasCollection(uid, params));
    return snapshot.docs.map((d) => normalizeTarea(d.data() as TareaCañaveral));
  },

  getTarea: async (
    uid: string,
    params: TareaCañaveralPathParams,
    tareaId: string
  ): Promise<TareaCañaveral | null> => {
    const docSnap = await getDoc(tareaDoc(uid, params, tareaId));
    if (!docSnap.exists()) return null;
    return normalizeTarea(docSnap.data() as TareaCañaveral);
  },

  updateTarea: async (
    uid: string,
    params: TareaCañaveralPathParams,
    tareaId: string,
    partial: Partial<
      Pick<
        TareaCañaveral,
        | 'nombre'
        | 'superficieHa'
        | 'costoManoObraHa'
        | 'costoMaquinariaHa'
        | 'costoContratistaHa'
        | 'notas'
        | 'fechaEjecucion'
      >
    > & { insumos?: InsumoTarea[] },
    usuario?: MetaUsuarioTarea
  ): Promise<void> => {
    const existing = await tareaCañaveralService.getTarea(uid, params, tareaId);
    if (!existing) throw new Error(mensajes.negocio.tareaNoEncontrada);

    const merged = { ...existing, ...partial };
    const insumosBase = partial.insumos ?? existing.insumos.map(({ nombre, dosisHa, costoUnitario }) => ({
      nombre,
      dosisHa,
      costoUnitario,
    }));
    const { insumos, costoTotal } = calcularCostoTarea(
      insumosBase,
      merged.costoManoObraHa,
      merged.costoMaquinariaHa,
      merged.costoContratistaHa,
      merged.superficieHa
    );

    const historial = [...(existing.historial ?? [])];
    if (usuario) {
      const detalle = describirCambiosTexto(
        {
          nombre: existing.nombre,
          superficieHa: existing.superficieHa,
          notas: existing.notas ?? '',
          costoManoObraHa: existing.costoManoObraHa,
          costoMaquinariaHa: existing.costoMaquinariaHa,
          costoContratistaHa: existing.costoContratistaHa,
        },
        {
          nombre: merged.nombre,
          superficieHa: merged.superficieHa,
          notas: merged.notas ?? '',
          costoManoObraHa: merged.costoManoObraHa,
          costoMaquinariaHa: merged.costoMaquinariaHa,
          costoContratistaHa: merged.costoContratistaHa,
        },
        {
          nombre: 'Nombre',
          superficieHa: 'Superficie (ha)',
          notas: 'Notas',
          costoManoObraHa: 'M.O. / ha',
          costoMaquinariaHa: 'Maquinaria / ha',
          costoContratistaHa: 'Contratista / ha',
        }
      );
      historial.push(entradaHistorial(usuario, 'EDICION', detalle));
    }

    await updateDoc(tareaDoc(uid, params, tareaId), {
      ...partial,
      insumos,
      costoTotal,
      historial,
      updatedAt: Timestamp.now(),
    });
    await syncCostoPlantacion(uid, params);
  },

  cambiarEstado: async (
    uid: string,
    params: TareaCañaveralPathParams,
    tareaId: string,
    nuevoEstado: EstadoTarea,
    usuario?: MetaUsuarioTarea
  ): Promise<void> => {
    const tarea = await tareaCañaveralService.getTarea(uid, params, tareaId);
    if (!tarea) throw new Error(mensajes.negocio.tareaNoEncontrada);

    const transiciones: Record<EstadoTarea, EstadoTarea[]> = {
      EN_PLAN: ['PLAN_APROBADO'],
      PLAN_APROBADO: ['LABOR_EJECUTADA', 'EN_PLAN'],
      LABOR_EJECUTADA: [],
    };

    if (!transiciones[tarea.estado].includes(nuevoEstado)) {
      throw new Error(mensajes.negocio.transicionInvalida(tarea.estado, nuevoEstado));
    }

    const updates: Partial<TareaCañaveral> = {
      estado: nuevoEstado,
      updatedAt: Timestamp.now(),
    };

    if (nuevoEstado === 'LABOR_EJECUTADA' && !tarea.fechaEjecucion) {
      updates.fechaEjecucion = Timestamp.now();
    }

    const historial = [...(tarea.historial ?? [])];
    if (usuario) {
      historial.push(
        entradaHistorial(
          usuario,
          'CAMBIO_ESTADO',
          detalleCambioEstado(tarea.estado, nuevoEstado)
        )
      );
    }

    await updateDoc(tareaDoc(uid, params, tareaId), {
      ...updates,
      historial,
    });
  },

  deleteTarea: async (
    uid: string,
    params: TareaCañaveralPathParams,
    tareaId: string
  ): Promise<void> => {
    await updateDoc(tareaDoc(uid, params, tareaId), { costoTotal: 0 });
    await syncCostoPlantacion(uid, params);
  },
};