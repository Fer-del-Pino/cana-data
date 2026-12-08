import { collection, doc, getDoc, getDocs, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { calcularCostoTarea, tareaCuentaEnCostoZafra } from '../lib/calcularCostoTarea';
import { mensajes } from '../lib/mensajes';
import { paths } from '../lib/firestorePaths';
import { EstadoTarea, InsumoTarea, TareaZafra } from '../types';
import { plantillaTareaService } from './plantillaTareaService';
import { zafraService } from './zafraService';
import { db } from './firebase';

export interface TareaPathParams {
  prodId: string;
  estId: string;
  loteId: string;
  cañaveralId: string;
}

export interface ResumenCostos {
  estimado: number;
  comprometido: number;
  ejecutado: number;
  totalCierre: number;
  amortizacion: number;
}

const tareaDoc = (
  uid: string,
  params: TareaPathParams,
  zafraId: string,
  tareaId: string
) =>
  doc(
    db,
    paths.tarea(
      uid,
      params.prodId,
      params.estId,
      params.loteId,
      params.cañaveralId,
      zafraId,
      tareaId
    )
  );

const tareasCollection = (uid: string, params: TareaPathParams, zafraId: string) =>
  collection(
    db,
    paths.tareas(uid, params.prodId, params.estId, params.loteId, params.cañaveralId, zafraId)
  );

const buildTareaConCostos = (
  base: Omit<TareaZafra, 'costoTotal' | 'insumos'> & { insumos: InsumoTarea[] }
): Pick<TareaZafra, 'insumos' | 'costoTotal'> => {
  const { insumos, costoTotal } = calcularCostoTarea(
    base.insumos,
    base.costoManoObraHa,
    base.costoMaquinariaHa,
    base.costoContratistaHa,
    base.superficieHa
  );
  return { insumos, costoTotal };
};

const syncCostosZafra = async (
  uid: string,
  params: TareaPathParams,
  zafraId: string
): Promise<void> => {
  const tareas = await tareaService.getTareas(uid, params, zafraId);
  const totalCierre = tareas
    .filter((t) => tareaCuentaEnCostoZafra(t.estado))
    .reduce((s, t) => s + t.costoTotal, 0);
  await zafraService.agregarCostosDesdeTareas(
    uid,
    params.prodId,
    params.estId,
    params.loteId,
    params.cañaveralId,
    zafraId,
    totalCierre
  );
};

export const tareaService = {
  createTareaDesdePlantilla: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string,
    plantillaId: string,
    superficieHa: number,
    extras?: {
      ordenTrabajoId?: string;
      fechaPlanificada?: Timestamp;
      responsable?: string;
    }
  ): Promise<TareaZafra> => {
    const plantilla = await plantillaTareaService.getPlantilla(uid, plantillaId);
    if (!plantilla) throw new Error(mensajes.negocio.plantillaNoEncontrada);

    const tareaId = uuidv4();
    const now = Timestamp.now();
    const base = {
      id: tareaId,
      plantillaId,
      nombre: plantilla.nombre,
      categoria: plantilla.categoria,
      estado: 'EN_PLAN' as EstadoTarea,
      superficieHa,
      insumos: plantilla.insumos,
      costoManoObraHa: plantilla.costoManoObraHa,
      costoMaquinariaHa: plantilla.costoMaquinariaHa,
      costoContratistaHa: plantilla.costoContratistaHa,
      notas: plantilla.notas,
      ...(extras?.ordenTrabajoId ? { ordenTrabajoId: extras.ordenTrabajoId } : {}),
      ...(extras?.fechaPlanificada ? { fechaPlanificada: extras.fechaPlanificada } : {}),
      ...(extras?.responsable ? { responsable: extras.responsable } : {}),
      createdAt: now,
      updatedAt: now,
    };

    const tarea: TareaZafra = { ...base, ...buildTareaConCostos(base) };
    await setDoc(tareaDoc(uid, params, zafraId, tareaId), tarea);
    return tarea;
  },

  createTareaAdHoc: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string,
    data: Omit<
      TareaZafra,
      'id' | 'estado' | 'costoTotal' | 'insumos' | 'createdAt' | 'updatedAt'
    > & { insumos: InsumoTarea[] }
  ): Promise<TareaZafra> => {
    const tareaId = uuidv4();
    const now = Timestamp.now();
    const base = {
      ...data,
      id: tareaId,
      estado: 'EN_PLAN' as EstadoTarea,
      createdAt: now,
      updatedAt: now,
    };

    const tarea: TareaZafra = { ...base, ...buildTareaConCostos(base) };
    await setDoc(tareaDoc(uid, params, zafraId, tareaId), tarea);
    return tarea;
  },

  getTareas: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string
  ): Promise<TareaZafra[]> => {
    const snapshot = await getDocs(tareasCollection(uid, params, zafraId));
    return snapshot.docs.map((d) => d.data() as TareaZafra);
  },

  getTarea: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string,
    tareaId: string
  ): Promise<TareaZafra | null> => {
    const docSnap = await getDoc(tareaDoc(uid, params, zafraId, tareaId));
    if (!docSnap.exists()) return null;
    return docSnap.data() as TareaZafra;
  },

  updateTarea: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string,
    tareaId: string,
    partial: Partial<TareaZafra>
  ): Promise<void> => {
    const existing = await tareaService.getTarea(uid, params, zafraId, tareaId);
    if (!existing) throw new Error(mensajes.negocio.tareaNoEncontrada);

    if (existing.estado === 'LABOR_EJECUTADA') {
      const allowed: Partial<TareaZafra> = {};
      if (partial.notas !== undefined) allowed.notas = partial.notas;
      if (partial.fechaEjecucion !== undefined) allowed.fechaEjecucion = partial.fechaEjecucion;
      partial = allowed;
    }

    const merged: TareaZafra = {
      ...existing,
      ...partial,
      updatedAt: Timestamp.now(),
    };

    const costos = buildTareaConCostos({
      ...merged,
      insumos: merged.insumos.map(({ nombre, dosisHa, costoUnitario }) => ({
        nombre,
        dosisHa,
        costoUnitario,
      })),
    });

    await updateDoc(tareaDoc(uid, params, zafraId, tareaId), {
      ...partial,
      ...costos,
      updatedAt: Timestamp.now(),
    });

    await syncCostosZafra(uid, params, zafraId);
  },

  cambiarEstado: async (
    uid: string,
    params: TareaPathParams,
    zafraId: string,
    tareaId: string,
    nuevoEstado: EstadoTarea
  ): Promise<TareaZafra> => {
    const tarea = await tareaService.getTarea(uid, params, zafraId, tareaId);
    if (!tarea) throw new Error(mensajes.negocio.tareaNoEncontrada);

    const transiciones: Record<EstadoTarea, EstadoTarea[]> = {
      EN_PLAN: ['PLAN_APROBADO'],
      PLAN_APROBADO: ['LABOR_EJECUTADA', 'EN_PLAN'],
      LABOR_EJECUTADA: [],
    };

    if (!transiciones[tarea.estado].includes(nuevoEstado)) {
      throw new Error(mensajes.negocio.transicionInvalida(tarea.estado, nuevoEstado));
    }

    const updates: Partial<TareaZafra> = {
      estado: nuevoEstado,
      updatedAt: Timestamp.now(),
    };

    if (nuevoEstado === 'LABOR_EJECUTADA' && !tarea.fechaEjecucion) {
      updates.fechaEjecucion = Timestamp.now();
    }

    await updateDoc(tareaDoc(uid, params, zafraId, tareaId), updates);
    await syncCostosZafra(uid, params, zafraId);

    return { ...tarea, ...updates };
  },

  calcularResumenCostos: (tareas: TareaZafra[], amortizacion = 0): ResumenCostos => {
    const sum = (estado: EstadoTarea) =>
      tareas.filter((t) => t.estado === estado).reduce((s, t) => s + t.costoTotal, 0);

    const comprometido = sum('PLAN_APROBADO');
    const ejecutado = sum('LABOR_EJECUTADA');

    return {
      estimado: sum('EN_PLAN'),
      comprometido,
      ejecutado,
      totalCierre: comprometido + ejecutado + amortizacion,
      amortizacion,
    };
  },
};