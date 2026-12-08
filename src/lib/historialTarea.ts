import { Timestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { AccionHistorialTarea, EntradaHistorialTarea, ESTADO_TAREA_LABELS, EstadoTarea } from '../types';

export interface MetaUsuarioTarea {
  nombre: string;
  email: string;
}

export function entradaHistorial(
  usuario: MetaUsuarioTarea,
  accion: AccionHistorialTarea,
  detalle: string
): EntradaHistorialTarea {
  return {
    id: uuidv4(),
    fecha: Timestamp.now(),
    usuarioNombre: usuario.nombre,
    usuarioEmail: usuario.email,
    accion,
    detalle,
  };
}

const formatear = (valor: unknown): string => {
  if (valor == null || valor === '') return '—';
  if (typeof valor === 'number') return String(valor);
  return String(valor);
};

export function describirCambiosTexto(
  anterior: Record<string, unknown>,
  nuevo: Record<string, unknown>,
  etiquetas: Record<string, string>
): string {
  const cambios: string[] = [];
  for (const [key, label] of Object.entries(etiquetas)) {
    const a = anterior[key];
    const b = nuevo[key];
    if (a !== b && (a != null || b != null)) {
      cambios.push(`${label}: ${formatear(a)} → ${formatear(b)}`);
    }
  }
  return cambios.length > 0 ? cambios.join(' · ') : 'Sin cambios en los datos.';
}

export function detalleCambioEstado(desde: EstadoTarea, hasta: EstadoTarea): string {
  return `Estado: ${ESTADO_TAREA_LABELS[desde]} → ${ESTADO_TAREA_LABELS[hasta]}`;
}