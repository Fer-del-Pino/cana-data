import { GestionZafraConfig, ModoGestionZafra, ProductorNegocio } from '../types';

export const GESTION_ZAFRA_DEFAULT: GestionZafraConfig = {
  modo: 'MANUAL',
  abrirSiguienteAutomatico: true,
  mesApertura: 9,
  diaApertura: 1,
};

export const getGestionZafra = (productor: ProductorNegocio | null | undefined): GestionZafraConfig => ({
  ...GESTION_ZAFRA_DEFAULT,
  ...productor?.gestionZafra,
});

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const labelModoGestionZafra = (modo: ModoGestionZafra): string => {
  switch (modo) {
    case 'POR_COSECHA':
      return 'Automático al cosechar';
    case 'POR_FECHA_FIJA':
      return 'Automático por fecha';
    default:
      return 'Manual';
  }
};

export const previewFechaApertura = (mes: number, dia: number): string => {
  const nombreMes = MESES[Math.max(0, Math.min(11, mes - 1))] ?? '—';
  return `cada ${dia} de ${nombreMes}`;
};

export const hoyISO = (): string => new Date().toISOString().split('T')[0];

export const fechaAperturaCumplida = (mes: number, dia: number, hoy = new Date()): boolean => {
  const limite = new Date(hoy.getFullYear(), mes - 1, dia);
  limite.setHours(0, 0, 0, 0);
  const actual = new Date(hoy);
  actual.setHours(0, 0, 0, 0);
  return actual.getTime() >= limite.getTime();
};