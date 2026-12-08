import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { labelCañaveral, labelZafra } from '../lib/nombreCañaveral';
import { paths } from '../lib/firestorePaths';
import { mensajes } from '../lib/mensajes';
import {
  EstadoOrdenTrabajo,
  EstadoTarea,
  OrdenTrabajo,
  OrdenTrabajoLinea,
} from '../types';
import { cañaveralService } from './cañaveralService';
import { db } from './firebase';
import { loteService } from './loteService';
import { plantillaTareaService } from './plantillaTareaService';
import { tareaService } from './tareaService';
import { getZafraPeriodo, zafraService } from './zafraService';

export interface ZafraObjetivoOT {
  estId: string;
  loteId: string;
  cañaveralId: string;
  zafraId: string;
  superficieHa: number;
}

export interface CrearOTDesdePlantillaInput {
  titulo: string;
  plantillaId: string;
  fechaPlanificada?: Date;
  responsable?: string;
  notas?: string;
  /** Zafras abiertas seleccionadas + ha por fila */
  destinos: ZafraObjetivoOT[];
}

const emptyResumen = (): Partial<Record<EstadoTarea, number>> => ({
  EN_PLAN: 0,
  PLAN_APROBADO: 0,
  LABOR_EJECUTADA: 0,
});

async function nextCodigo(uid: string, prodId: string): Promise<string> {
  const year = new Date().getFullYear();
  const snap = await getDocs(collection(db, paths.ordenesTrabajo(uid, prodId)));
  const prefix = `OT-${year}-`;
  let max = 0;
  for (const d of snap.docs) {
    const codigo = (d.data() as OrdenTrabajo).codigo ?? '';
    if (codigo.startsWith(prefix)) {
      const n = parseInt(codigo.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const ordenTrabajoService = {
  listar: async (uid: string, prodId: string): Promise<OrdenTrabajo[]> => {
    const snap = await getDocs(collection(db, paths.ordenesTrabajo(uid, prodId)));
    return snap.docs
      .map((d) => d.data() as OrdenTrabajo)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  },

  get: async (uid: string, prodId: string, otId: string): Promise<OrdenTrabajo | null> => {
    const snap = await getDoc(doc(db, paths.ordenTrabajo(uid, prodId, otId)));
    if (!snap.exists()) return null;
    return snap.data() as OrdenTrabajo;
  },

  getLineas: async (
    uid: string,
    prodId: string,
    otId: string
  ): Promise<OrdenTrabajoLinea[]> => {
    const snap = await getDocs(collection(db, paths.ordenTrabajoLineas(uid, prodId, otId)));
    return snap.docs.map((d) => d.data() as OrdenTrabajoLinea);
  },

  /**
   * Crea OT + N tareas de zafra desde una plantilla (1 plantilla × N zafras).
   */
  crearDesdePlantilla: async (
    uid: string,
    prodId: string,
    input: CrearOTDesdePlantillaInput
  ): Promise<OrdenTrabajo> => {
    if (!input.titulo.trim()) {
      throw new Error('Falta el título de la orden de trabajo.');
    }
    if (!input.plantillaId) {
      throw new Error(mensajes.validacion.plantillaRequerida);
    }
    if (!input.destinos.length) {
      throw new Error('Seleccioná al menos una zafra abierta.');
    }
    for (const d of input.destinos) {
      if (!d.superficieHa || d.superficieHa <= 0) {
        throw new Error(mensajes.validacion.superficieInvalida);
      }
    }

    const plantilla = await plantillaTareaService.getPlantilla(uid, input.plantillaId);
    if (!plantilla) throw new Error(mensajes.negocio.plantillaNoEncontrada);

    const otId = uuidv4();
    const now = Timestamp.now();
    const codigo = await nextCodigo(uid, prodId);
    const fechaTs = input.fechaPlanificada
      ? Timestamp.fromDate(input.fechaPlanificada)
      : undefined;
    const responsable = input.responsable?.trim() || undefined;

    const lineas: OrdenTrabajoLinea[] = [];
    const resumen = emptyResumen();
    resumen.EN_PLAN = input.destinos.length;

    for (const dest of input.destinos) {
      const [cañaveral, lote, zafra] = await Promise.all([
        cañaveralService.getCañaveral(
          uid,
          prodId,
          dest.estId,
          dest.loteId,
          dest.cañaveralId
        ),
        loteService.getLote(uid, prodId, dest.estId, dest.loteId),
        zafraService.getZafra(
          uid,
          prodId,
          dest.estId,
          dest.loteId,
          dest.cañaveralId,
          dest.zafraId
        ),
      ]);
      if (!cañaveral) throw new Error(mensajes.negocio.cañaveralNoEncontrado);
      if (!zafra) throw new Error(mensajes.negocio.zafraNoEncontrada);
      if (zafra.estado !== 'ABIERTA') {
        throw new Error(
          `La zafra ${getZafraPeriodo(zafra)} no está abierta; no se puede incluir en la OT.`
        );
      }

      const tarea = await tareaService.createTareaDesdePlantilla(
        uid,
        {
          prodId,
          estId: dest.estId,
          loteId: dest.loteId,
          cañaveralId: dest.cañaveralId,
        },
        dest.zafraId,
        input.plantillaId,
        dest.superficieHa,
        {
          ordenTrabajoId: otId,
          fechaPlanificada: fechaTs,
          responsable,
        }
      );

      const lineaId = uuidv4();
      const linea: OrdenTrabajoLinea = {
        id: lineaId,
        estId: dest.estId,
        loteId: dest.loteId,
        cañaveralId: dest.cañaveralId,
        zafraId: dest.zafraId,
        tareaId: tarea.id,
        plantillaId: input.plantillaId,
        nombreLabor: plantilla.nombre,
        loteNombre: lote?.nombre,
        cañaveralLabel: labelCañaveral(cañaveral, lote?.nombre),
        zafraPeriodo: getZafraPeriodo(zafra),
        superficieHa: dest.superficieHa,
      };
      lineas.push(linea);
    }

    const ot: OrdenTrabajo = {
      id: otId,
      codigo,
      titulo: input.titulo.trim(),
      estado: 'ABIERTA',
      fechaPlanificada: fechaTs,
      responsable,
      notas: input.notas?.trim() || undefined,
      plantillaId: input.plantillaId,
      plantillaNombre: plantilla.nombre,
      cantidadTareas: lineas.length,
      resumenEstados: resumen,
      createdAt: now,
      updatedAt: now,
    };

    // Batch OT + lineas (tareas ya escritas)
    let batch = writeBatch(db);
    let ops = 0;
    const commitIfNeeded = async () => {
      if (ops >= 400) {
        await batch.commit();
        batch = writeBatch(db);
        ops = 0;
      }
    };

    batch.set(doc(db, paths.ordenTrabajo(uid, prodId, otId)), ot);
    ops++;

    for (const linea of lineas) {
      await commitIfNeeded();
      batch.set(
        doc(db, paths.ordenTrabajoLinea(uid, prodId, otId, linea.id)),
        linea
      );
      ops++;
    }
    await batch.commit();

    return ot;
  },

  recalcularResumen: async (
    uid: string,
    prodId: string,
    otId: string
  ): Promise<OrdenTrabajo | null> => {
    const ot = await ordenTrabajoService.get(uid, prodId, otId);
    if (!ot) return null;

    const lineas = await ordenTrabajoService.getLineas(uid, prodId, otId);
    const resumen = emptyResumen();
    let todasEjecutadas = lineas.length > 0;

    for (const linea of lineas) {
      const tarea = await tareaService.getTarea(
        uid,
        {
          prodId,
          estId: linea.estId,
          loteId: linea.loteId,
          cañaveralId: linea.cañaveralId,
        },
        linea.zafraId,
        linea.tareaId
      );
      const estado = tarea?.estado ?? 'EN_PLAN';
      resumen[estado] = (resumen[estado] ?? 0) + 1;
      if (estado !== 'LABOR_EJECUTADA') todasEjecutadas = false;
    }

    const updates: Partial<OrdenTrabajo> = {
      cantidadTareas: lineas.length,
      resumenEstados: resumen,
      updatedAt: Timestamp.now(),
    };
    if (ot.estado === 'ABIERTA' && todasEjecutadas && lineas.length > 0) {
      updates.estado = 'CERRADA';
    }

    await updateDoc(doc(db, paths.ordenTrabajo(uid, prodId, otId)), updates);
    return { ...ot, ...updates };
  },

  /**
   * Cambia estado de varias tareas de la OT (y recalcula resumen).
   */
  cambiarEstadoMasivo: async (
    uid: string,
    prodId: string,
    otId: string,
    lineas: OrdenTrabajoLinea[],
    nuevoEstado: EstadoTarea
  ): Promise<void> => {
    for (const linea of lineas) {
      try {
        await tareaService.cambiarEstado(
          uid,
          {
            prodId,
            estId: linea.estId,
            loteId: linea.loteId,
            cañaveralId: linea.cañaveralId,
          },
          linea.zafraId,
          linea.tareaId,
          nuevoEstado
        );
      } catch {
        // Transición inválida en alguna línea: se salta
      }
    }
    await ordenTrabajoService.recalcularResumen(uid, prodId, otId);
  },

  cerrar: async (uid: string, prodId: string, otId: string): Promise<void> => {
    await updateDoc(doc(db, paths.ordenTrabajo(uid, prodId, otId)), {
      estado: 'CERRADA' as EstadoOrdenTrabajo,
      updatedAt: Timestamp.now(),
    });
  },

  /** Zafras abiertas enriquecidas para multiselect de OT */
  listarZafrasAbiertasParaOT: async (uid: string, prodId: string) => {
    const abiertas = await zafraService.getZafrasAbiertas(uid, prodId);
    const result: Array<{
      estId: string;
      loteId: string;
      cañaveralId: string;
      zafraId: string;
      periodo: string;
      label: string;
      superficieHa: number;
      loteNombre: string;
      estNombre: string;
    }> = [];

    for (const z of abiertas) {
      const [cañaveral, lote] = await Promise.all([
        cañaveralService.getCañaveral(uid, prodId, z.estId, z.loteId, z.cañaveralId),
        loteService.getLote(uid, prodId, z.estId, z.loteId),
      ]);
      if (!cañaveral) continue;
      const periodo = getZafraPeriodo(z);
      result.push({
        estId: z.estId,
        loteId: z.loteId,
        cañaveralId: z.cañaveralId,
        zafraId: z.id,
        periodo,
        label: labelZafra(periodo, cañaveral, lote?.nombre, {
          superficieHa: cañaveral.superficieHa,
        }),
        superficieHa: cañaveral.superficieHa,
        loteNombre: lote?.nombre ?? '',
        estNombre: '',
      });
    }

    return result.sort((a, b) => a.label.localeCompare(b.label));
  },
};
