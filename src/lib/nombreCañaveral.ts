import { Timestamp } from 'firebase/firestore';
import { EDAD_CAÑAVERAL_LABELS } from './edadCañaveral';
import { EdadCañaveral } from '../types';

/** Nombre persistido: lote + variedad + año de plantación */
export function nombreCañaveralSugerido(
  lote: string,
  variedad: string,
  fechaPlantacionISO: string
): string {
  const year = fechaPlantacionISO.slice(0, 4) || '';
  const varPart =
    variedad && variedad.trim() && variedad.trim() !== 'Sin especificar'
      ? variedad.trim()
      : 'Caña';
  return [lote.trim(), varPart, year].filter(Boolean).join(' ');
}

function yearFromPlantacion(fecha: Date | Timestamp | string | undefined): string {
  if (!fecha) return '';
  if (typeof fecha === 'string') return fecha.slice(0, 4) || '';
  const d =
    fecha instanceof Timestamp
      ? fecha.toDate()
      : fecha instanceof Date
        ? fecha
        : new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return String(d.getFullYear());
}

export interface LabelCañaveralInput {
  nombre?: string;
  variedad?: string;
  edad?: EdadCañaveral;
  fechaPlantacion?: Timestamp | Date | string;
  superficieHa?: number;
}

/**
 * Etiqueta canónica para UI: lote · variedad · año · edad
 * (no depende del nombre libre del documento).
 */
export function labelCañaveral(
  c: LabelCañaveralInput,
  loteNombre?: string
): string {
  const lote = (loteNombre ?? '').trim();
  const variedad =
    c.variedad && c.variedad.trim() && c.variedad.trim() !== 'Sin especificar'
      ? c.variedad.trim()
      : 'Caña';
  const year = yearFromPlantacion(c.fechaPlantacion);
  const edad = c.edad ? EDAD_CAÑAVERAL_LABELS[c.edad] : '';
  const core = [lote, variedad, year, edad].filter(Boolean).join(' · ');
  if (!core) return c.nombre?.trim() || 'Cañaveral';

  // Alias legacy si el nombre libre difiere del sugerido
  if (c.nombre?.trim() && lote) {
    const sugerido = nombreCañaveralSugerido(
      lote,
      variedad,
      year ? `${year}-01-01` : ''
    );
    if (c.nombre.trim() !== sugerido && !core.includes(c.nombre.trim())) {
      return `${core} · “${c.nombre.trim()}”`;
    }
  }
  return core;
}

export function labelZafra(
  periodo: string,
  cañaveral: LabelCañaveralInput,
  loteNombre?: string,
  opts?: { superficieHa?: number }
): string {
  const labelC = labelCañaveral(cañaveral, loteNombre);
  const ha =
    opts?.superficieHa ?? cañaveral.superficieHa;
  const haPart =
    ha != null && !Number.isNaN(ha) ? ` · ${Number(ha).toFixed(2)} ha` : '';
  return `Zafra ${periodo} · ${labelC}${haPart}`;
}
