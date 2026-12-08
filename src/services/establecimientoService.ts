import { collection, doc, getDoc, getDocs, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import { poligonoFromFirestore, poligonoToFirestore } from '../lib/poligonoFirestore';
import {
  camposEliminacion,
  camposRestauracion,
  esActivo,
  MetaUsuarioAccion,
} from '../lib/softDelete';
import { Establecimiento, GeoJSONPolygon } from '../types';
import { auditoriaService } from './auditoriaService';
import { db } from './firebase';

const normalizeEst = (data: Establecimiento): Establecimiento => ({
  ...data,
  poligono: poligonoFromFirestore(
    data.poligono as Parameters<typeof poligonoFromFirestore>[0]
  ),
});

const prepareEstForFirestore = (est: Establecimiento): Record<string, unknown> => {
  const { poligono, ...rest } = est;
  return {
    ...rest,
    ...(poligono ? { poligono: poligonoToFirestore(poligono) } : {}),
  };
};

export const establecimientoService = {
  createEstablecimiento: async (
    uid: string,
    prodId: string,
    data: Omit<Establecimiento, 'id' | 'productorId' | 'createdAt'>,
    usuario?: MetaUsuarioAccion
  ): Promise<Establecimiento> => {
    const estId = uuidv4();
    const establecimiento: Establecimiento = {
      ...data,
      eliminado: false,
      id: estId,
      productorId: prodId,
      createdAt: Timestamp.now(),
    };

    await setDoc(
      doc(db, paths.establecimiento(uid, prodId, estId)),
      prepareEstForFirestore(establecimiento)
    );

    if (usuario) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'ESTABLECIMIENTO',
          accion: 'CREACION',
          entidadId: estId,
          entidadNombre: establecimiento.nombre,
          estId,
          detalle: `Establecimiento creado · zona ${establecimiento.zona}`,
        },
        usuario
      );
    }

    return establecimiento;
  },

  getEstablecimientos: async (
    uid: string,
    prodId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<Establecimiento[]> => {
    const snapshot = await getDocs(collection(db, paths.establecimientos(uid, prodId)));
    const all = snapshot.docs.map((d) => normalizeEst(d.data() as Establecimiento));
    if (opts?.incluirEliminados) return all;
    return all.filter(esActivo);
  },

  getEstablecimiento: async (
    uid: string,
    prodId: string,
    estId: string,
    opts?: { incluirEliminados?: boolean }
  ): Promise<Establecimiento | null> => {
    const estDoc = await getDoc(doc(db, paths.establecimiento(uid, prodId, estId)));
    if (!estDoc.exists()) return null;
    const data = normalizeEst(estDoc.data() as Establecimiento);
    if (!opts?.incluirEliminados && !esActivo(data)) return null;
    return data;
  },

  updateEstablecimiento: async (
    uid: string,
    prodId: string,
    estId: string,
    data: Partial<
      Pick<Establecimiento, 'nombre' | 'zona' | 'departamento' | 'provincia' | 'poligono'>
    >,
    usuario?: MetaUsuarioAccion
  ): Promise<void> => {
    const prev = await establecimientoService.getEstablecimiento(uid, prodId, estId, {
      incluirEliminados: true,
    });
    const { poligono, ...rest } = data;
    const firestoreUpdates: Record<string, unknown> = { ...rest };
    if (poligono !== undefined) {
      firestoreUpdates.poligono = poligono
        ? poligonoToFirestore(poligono as GeoJSONPolygon)
        : null;
    }
    await updateDoc(doc(db, paths.establecimiento(uid, prodId, estId)), firestoreUpdates);

    if (usuario && prev) {
      const cambios: string[] = [];
      if (data.nombre != null && data.nombre !== prev.nombre) {
        cambios.push(`nombre: ${prev.nombre} → ${data.nombre}`);
      }
      if (data.zona != null && data.zona !== prev.zona) {
        cambios.push(`zona: ${prev.zona} → ${data.zona}`);
      }
      if (data.departamento !== undefined && data.departamento !== prev.departamento) {
        cambios.push(`departamento: ${prev.departamento ?? '—'} → ${data.departamento ?? '—'}`);
      }
      if (data.provincia !== undefined && data.provincia !== prev.provincia) {
        cambios.push(`provincia: ${prev.provincia ?? '—'} → ${data.provincia ?? '—'}`);
      }
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'ESTABLECIMIENTO',
          accion: 'EDICION',
          entidadId: estId,
          entidadNombre: data.nombre ?? prev.nombre,
          estId,
          detalle: cambios.length > 0 ? cambios.join(' · ') : 'Datos actualizados',
        },
        usuario
      );
    }
  },

  softDelete: async (
    uid: string,
    prodId: string,
    estId: string,
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const est = await establecimientoService.getEstablecimiento(uid, prodId, estId, {
      incluirEliminados: true,
    });
    if (!est) throw new Error('Establecimiento no encontrado.');
    if (est.eliminado) return;

    await updateDoc(doc(db, paths.establecimiento(uid, prodId, estId)), camposEliminacion(usuario));

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'ESTABLECIMIENTO',
          accion: 'ELIMINACION',
          entidadId: estId,
          entidadNombre: est.nombre,
          estId,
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
    usuario: MetaUsuarioAccion,
    opts?: { skipAuditoria?: boolean }
  ): Promise<void> => {
    const est = await establecimientoService.getEstablecimiento(uid, prodId, estId, {
      incluirEliminados: true,
    });
    if (!est) throw new Error('Establecimiento no encontrado.');

    await updateDoc(doc(db, paths.establecimiento(uid, prodId, estId)), camposRestauracion());

    if (!opts?.skipAuditoria) {
      await auditoriaService.registrar(
        uid,
        prodId,
        {
          tipo: 'ESTABLECIMIENTO',
          accion: 'RESTAURACION',
          entidadId: estId,
          entidadNombre: est.nombre,
          estId,
          detalle: 'Restaurado desde papelera',
        },
        usuario
      );
    }
  },
};
