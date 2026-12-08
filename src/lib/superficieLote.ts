import { CañaveralMVP } from '../types';

export interface ResumenSuperficieLote {
  loteTotalHa: number;
  plantadoHa: number;
  libreHa: number;
  porcentajePlantado: number;
  excede: boolean;
}

const TOLERANCIA_HA = 0.001;

const haActiva = (c: Pick<CañaveralMVP, 'superficieHa' | 'activo'>): number =>
  c.activo === false ? 0 : c.superficieHa;

export function calcularResumenSuperficie(
  loteTotalHa: number,
  cañaverales: Pick<CañaveralMVP, 'superficieHa' | 'activo'>[]
): ResumenSuperficieLote {
  const plantadoHa = cañaverales.reduce((sum, c) => sum + haActiva(c), 0);
  const libreHa = Math.max(0, loteTotalHa - plantadoHa);

  return {
    loteTotalHa,
    plantadoHa,
    libreHa,
    porcentajePlantado: loteTotalHa > 0 ? Math.min(100, (plantadoHa / loteTotalHa) * 100) : 0,
    excede: plantadoHa > loteTotalHa + TOLERANCIA_HA,
  };
}

export function validarNuevaSuperficieCañaveral(
  loteTotalHa: number,
  cañaveralesExistentes: Pick<CañaveralMVP, 'superficieHa' | 'id' | 'activo'>[],
  superficieNueva: number,
  excludeCañaveralId?: string
): { valido: boolean; plantadoActual: number; libreDisponible: number } {
  const plantadoActual = cañaveralesExistentes
    .filter((c) => c.id !== excludeCañaveralId)
    .reduce((sum, c) => sum + haActiva(c), 0);

  const libreDisponible = Math.max(0, loteTotalHa - plantadoActual);
  const valido = plantadoActual + superficieNueva <= loteTotalHa + TOLERANCIA_HA;

  return { valido, plantadoActual, libreDisponible };
}