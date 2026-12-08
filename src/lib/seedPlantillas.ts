import { CategoriaTarea, InsumoTarea, PlantillaTarea } from '../types';

export interface PlantillaSeed
  extends Omit<PlantillaTarea, 'id' | 'createdAt'> {}

export const SEED_PLANTILLAS: PlantillaSeed[] = [
  {
    nombre: 'Herbicida pre-emergente',
    categoria: 'AGROQUIMICOS',
    descripcion: 'Aplicación de herbicida pre-emergente de amplio espectro',
    insumos: [
      { nombre: 'Atrazina 50%', dosisHa: 2.5, costoUnitario: 8 },
      { nombre: 'Aceite mineral', dosisHa: 0.5, costoUnitario: 3 },
    ],
    costoManoObraHa: 5,
    costoMaquinariaHa: 12,
    costoContratistaHa: 0,
    activa: true,
  },
  {
    nombre: 'Fertilización base NPK',
    categoria: 'FERTILIZACION',
    descripcion: 'Aplicación de fertilizante granulado al inicio de zafra',
    insumos: [
      { nombre: 'Urea 46%', dosisHa: 80, costoUnitario: 0.45 },
      { nombre: 'Superfosfato', dosisHa: 100, costoUnitario: 0.35 },
    ],
    costoManoObraHa: 3,
    costoMaquinariaHa: 15,
    costoContratistaHa: 0,
    activa: true,
  },
  {
    nombre: 'Aplicación foliar',
    categoria: 'FERTILIZACION',
    descripcion: 'Fertilización foliar con micronutrientes',
    insumos: [{ nombre: 'Mezcla foliar NPK', dosisHa: 2, costoUnitario: 12 }],
    costoManoObraHa: 4,
    costoMaquinariaHa: 10,
    costoContratistaHa: 0,
    activa: true,
  },
  {
    nombre: 'Deshoje manual',
    categoria: 'MANUAL',
    descripcion: 'Eliminación manual de hojas secas',
    insumos: [],
    costoManoObraHa: 0,
    costoMaquinariaHa: 0,
    costoContratistaHa: 45,
    activa: true,
  },
  {
    nombre: 'Rastra + rollo',
    categoria: 'MECANICA',
    descripcion: 'Laboreo mecánico con rastra y rollo',
    insumos: [],
    costoManoObraHa: 0,
    costoMaquinariaHa: 18,
    costoContratistaHa: 0,
    activa: true,
  },
  {
    nombre: 'Cosecha mecanizada',
    categoria: 'COSECHA',
    descripcion: 'Corte y carga mecanizada de caña',
    insumos: [],
    costoManoObraHa: 0,
    costoMaquinariaHa: 0,
    costoContratistaHa: 28,
    activa: true,
  },
  {
    nombre: 'Flete a ingenio',
    categoria: 'FLETE',
    descripcion: 'Transporte de caña cortada al ingenio',
    insumos: [],
    costoManoObraHa: 0,
    costoMaquinariaHa: 0,
    costoContratistaHa: 12,
    activa: true,
  },
  {
    nombre: 'Riego por goteo — ciclo',
    categoria: 'RIEGO',
    descripcion: 'Ciclo completo de riego por goteo',
    insumos: [{ nombre: 'Energía + mantenimiento', dosisHa: 1, costoUnitario: 25 }],
    costoManoObraHa: 2,
    costoMaquinariaHa: 8,
    costoContratistaHa: 0,
    activa: true,
  },
];

export const CATEGORIA_TAREA_LABELS: Record<CategoriaTarea, string> = {
  AGROQUIMICOS: 'Agroquímicos',
  FERTILIZACION: 'Fertilización',
  MANUAL: 'Manual',
  MECANICA: 'Mecánica',
  COSECHA: 'Cosecha',
  FLETE: 'Flete',
  RIEGO: 'Riego',
};

export const CATEGORIAS_TAREA: CategoriaTarea[] = Object.keys(
  CATEGORIA_TAREA_LABELS
) as CategoriaTarea[];

export function costoReferenciaHa(plantilla: {
  insumos: InsumoTarea[];
  costoManoObraHa: number;
  costoMaquinariaHa: number;
  costoContratistaHa: number;
}): number {
  const costoInsumos = plantilla.insumos.reduce(
    (s, i) => s + i.dosisHa * i.costoUnitario,
    0
  );
  return (
    costoInsumos +
    plantilla.costoManoObraHa +
    plantilla.costoMaquinariaHa +
    plantilla.costoContratistaHa
  );
}