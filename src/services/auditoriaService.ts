import { collection, doc, getDocs, setDoc, Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { paths } from '../lib/firestorePaths';
import { MetaUsuarioAccion } from '../lib/softDelete';
import {
  AccionAuditoria,
  EntradaAuditoria,
  TipoEntidadEstructura,
} from '../types';
import { db } from './firebase';

export const auditoriaService = {
  registrar: async (
    uid: string,
    prodId: string,
    data: {
      tipo: TipoEntidadEstructura;
      accion: AccionAuditoria;
      entidadId: string;
      entidadNombre: string;
      detalle: string;
      estId?: string;
      loteId?: string;
      cañaveralId?: string;
    },
    usuario: MetaUsuarioAccion
  ): Promise<void> => {
    const id = uuidv4();
    const entrada: EntradaAuditoria = {
      id,
      tipo: data.tipo,
      accion: data.accion,
      entidadId: data.entidadId,
      entidadNombre: data.entidadNombre,
      detalle: data.detalle,
      ...(data.estId ? { estId: data.estId } : {}),
      ...(data.loteId ? { loteId: data.loteId } : {}),
      ...(data.cañaveralId ? { cañaveralId: data.cañaveralId } : {}),
      usuarioNombre: usuario.nombre,
      usuarioEmail: usuario.email,
      fecha: Timestamp.now(),
    };
    await setDoc(doc(db, paths.auditoriaItem(uid, prodId, id)), entrada);
  },

  listar: async (uid: string, prodId: string, max = 200): Promise<EntradaAuditoria[]> => {
    const snapshot = await getDocs(collection(db, paths.auditoria(uid, prodId)));
    return snapshot.docs
      .map((d) => d.data() as EntradaAuditoria)
      .sort((a, b) => b.fecha.toMillis() - a.fecha.toMillis())
      .slice(0, max);
  },
};
