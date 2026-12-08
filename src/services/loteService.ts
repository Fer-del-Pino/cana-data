import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import {
  camposEliminacion,
  camposRestauracion,
  esActivo,
  MetaUsuarioAccion,
} from '../lib/softDelete';
import { poligonoFromFirestore, poligonoToFirestore } from '../lib/poligonoFirestore';
import { Lote } from '../types';
import { auditoriaService } from './auditoriaService';
import { establecimientoService } from './establecimientoService';
import { db } from './firebase';

const normalizeLote = (data: Lote): Lote => ({
  ...data,
  poligono: poligonoFromFirestore(data.poligono as Parameters<typeof poligonoFromFirestore>[0]),
});

const prepareLoteForFirestore = (lote: Lote): Record<string, unknown> => {
  const { poligono, ...rest } = lote;
  return {
    ...rest,
    ...(poligono ? { poligono: poligonoToFirestore(poligono) } : {}),
  };
};

export const loteService = {
  createLote: async (
    uid: string,
    prodId: string,
    estId: string,
    loteData: Omit<Lote, 'id' | 'createdAt'>,
    usuario?: MetaUsuarioAccion
  ): Promise<Lote> => {
    const loteId = uuidv4();
    const lote: Lote = {
      ...loteData,
      eliminado: false,
      id: loteId,
      establecimientoId: estId,
      createdAt: Timestamp.now(),
    };

    await setDoc(doc(db, paths.lote(uid, prodId, estId, loteId)), prepareLoteForFirestore(lote));

    if (usuario) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'LOTE',
          accion: 'CREACION',
          entidadId: loteId,
          entidadNombre: lote.nombre,
          estId,
          loteId,
          detalle: `Lote creado · ${lote.superficieTotalHa} ha legales`,
        },
        usuario
      );
    }

    return lote;
  },

  getLote: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<Lote | null> => {
    const loteDoc = await getDoc(doc(db, paths.lote(uid, prodId, estId, loteId)));
    if (!loteDoc.exists()) return null;
    const data = normalizeLote(loteDoc.data() as Lote);
    if (!opts?.incluirEliminados && !esActivo(data)) return null;
    return data;
  },

  getLotesByEstablecimiento: async (
    uid: string,
    prodId: string,
    estId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<Lote[]> => {
    const lotesSnapshot = await getDocs(collection(db, paths.lotes(uid, prodId, estId)));
    const all = lotesSnapshot.docs.map((d) => normalizeLote(d.data() as Lote));
    if (opts?.incluirEliminados) return all;
    return all.filter(esActivo);
  },

  getLotesByProductor: async (uid: string, prodId: string): Promise<Lote[]> => {
    return loteService.syncAllDisponibilidad(uid, prodId);
  },

  syncDisponibilidad: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string
  ): Promise<Lote | null> => {
    const lote = await loteService.getLote(uid, prodId, estId, loteId);
    if (!lote) return null;

    const snapshot = await getDocs(
      collection(db, paths.cañaverales(uid, prodId, estId, loteId))
    );
    const disponible = snapshot.empty;

    if (lote.disponible !== disponible) {
      await loteService.setDisponibilidad(uid, prodId, estId, loteId, disponible);
      return { ...lote, disponible };
    }

    return lote;
  },

  syncAllDisponibilidad: async (uid: string, prodId: string): Promise<Lote[]> => {
    const establecimientos = await establecimientoService.getEstablecimientos(uid, prodId);
    const lotes: Lote[] = [];

    for (const est of establecimientos) {
      const lotesEst = await loteService.getLotesByEstablecimiento(uid, prodId, est.id);
      for (const lote of lotesEst) {
        const synced = await loteService.syncDisponibilidad(uid, prodId, est.id, lote.id);
        if (synced) lotes.push(synced);
      }
    }

    return lotes;
  },

  updateLote: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    updates: Partial<Lote>,
    usuario?: MetaUsuarioAccion
  ): Promise<void> => {
    const prev = await loteService.getLote(uid, prodId, estId, loteId, { incluirEliminados: true });
    const { poligono, ...rest } = updates;
    const firestoreUpdates: Record<string, unknown> = { ...rest };
    if (poligono !== undefined) {
      firestoreUpdates.poligono = poligono ? poligonoToFirestore(poligono) : null;
    }
    await updateDoc(doc(db, paths.lote(uid, prodId, estId, loteId)), firestoreUpdates);

    if (usuario && prev) {
      const cambios: string[] = [];
      if (updates.nombre != null && updates.nombre !== prev.nombre) {
        cambios.push(`nombre: ${prev.nombre} → ${updates.nombre}`);
      }
      if (
        updates.superficieTotalHa != null &&
        updates.superficieTotalHa !== prev.superficieTotalHa
      ) {
        cambios.push(
          `superficie legal: ${prev.superficieTotalHa} → ${updates.superficieTotalHa} ha`
        );
      }
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'LOTE',
          accion: 'EDICION',
          entidadId: loteId,
          entidadNombre: updates.nombre ?? prev.nombre,
          estId,
          loteId,
          detalle: cambios.length > 0 ? cambios.join(' · ') : 'Datos del lote actualizados',
        },
        usuario
      );
    }
  },

  softDelete: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const lote = await loteService.getLote(uid, prodId, estId, loteId, { incluirEliminados: true });
    if (!lote) throw new Error('Lote no encontrado.');
    if (lote.eliminado) return;

    await updateDoc(
      doc(db, paths.lote(uid, prodId, estId, loteId)),
      camposEliminacion(usuario)
    );

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'LOTE',
          accion: 'ELIMINACION',
          entidadId: loteId,
          entidadNombre: lote.nombre,
          estId,
          loteId,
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
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const lote = await loteService.getLote(uid, prodId, estId, loteId, { incluirEliminados: true });
    if (!lote) throw new Error('Lote no encontrado.');

    await updateDoc(doc(db, paths.lote(uid, prodId, estId, loteId)), camposRestauracion());

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'LOTE',
          accion: 'RESTAURACION',
          entidadId: loteId,
          entidadNombre: lote.nombre,
          estId,
          loteId,
          detalle: 'Restaurado desde papelera',
        },
        usuario
      );
    }
  },

  setDisponibilidad: async (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    disponible: boolean
  ): Promise<void> => {
    await updateDoc(doc(db, paths.lote(uid, prodId, estId, loteId)), { disponible });
  },

  getLotesDisponibles: async (
    uid: string,
    prodId: string,
    estId: string
  ): Promise<Lote[]> => {
    const lotesSnapshot = await getDocs(
      query(collection(db, paths.lotes(uid, prodId, estId)), where('disponible', '==', true))
    );
    return lotesSnapshot.docs.map((d) => normalizeLote(d.data() as Lote));
  },

  filterLotes: async (
    uid: string,
    prodId: string,
    filters: {
      zona?: string;
      riegoInstalado?: boolean;
      disponible?: boolean;
    }
  ): Promise<Lote[]> => {
    const allLotes = await loteService.getLotesByProductor(uid, prodId);

    return allLotes.filter((lote) => {
      if (filters.zona && lote.regionAgroecologica !== filters.zona) return false;
      if (filters.riegoInstalado !== undefined) {
        const tieneRiego = lote.riegoInstalado !== 'NO';
        if (tieneRiego !== filters.riegoInstalado) return false;
      }
      if (filters.disponible !== undefined && lote.disponible !== filters.disponible) return false;
      return true;
    });
  },
};