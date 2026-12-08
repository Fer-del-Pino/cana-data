import { Timestamp } from 'firebase/firestore';
import { SoftDeleteFields } from '../types';

export interface MetaUsuarioAccion {
  nombre: string;
  email: string;
}

export const esActivo = (item: SoftDeleteFields | null | undefined): boolean =>
  item != null && item.eliminado !== true;

export const camposEliminacion = (usuario: MetaUsuarioAccion): Record<string, unknown> => ({
  eliminado: true,
  eliminadoAt: Timestamp.now(),
  eliminadoPorNombre: usuario.nombre,
  eliminadoPorEmail: usuario.email,
});

export const camposRestauracion = (): Record<string, unknown> => ({
  eliminado: false,
  eliminadoAt: null,
  eliminadoPorNombre: null,
  eliminadoPorEmail: null,
});
