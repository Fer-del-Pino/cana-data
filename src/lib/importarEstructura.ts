import * as XLSX from 'xlsx';
import { RiegoTipo } from '../types';

export interface FilaEstablecimiento {
  empresa?: string;
  nombre: string;
  zona: string;
  departamento?: string;
  provincia?: string;
}

export interface FilaLote {
  establecimiento: string;
  nombre: string;
  superficieHa: number;
  riegoInstalado: RiegoTipo;
  /** Opcional legacy: si viene en Excel viejo */
  regionAgroecologica?: string;
  empresa?: string;
}

export interface DatosImportacion {
  establecimientos: FilaEstablecimiento[];
  lotes: FilaLote[];
  errores: string[];
}

const normalizarClave = (key: string) =>
  key
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');

/** sheet_to_json deja las cabeceras tal cual ("Nombre establecimiento"); unificamos a snake_case. */
const normalizarFila = (row: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[normalizarClave(k)] = v;
  }
  return out;
};

const leerCelda = (row: Record<string, unknown>, ...keys: string[]): string => {
  for (const key of keys) {
    const val = row[normalizarClave(key)];
    if (val != null && String(val).trim() !== '') return String(val).trim();
  }
  return '';
};

const parseRiego = (value: string): RiegoTipo => {
  const v = value.trim().toUpperCase();
  if (v === 'SI' || v === 'SÍ' || v === 'S') return 'SI';
  if (v === 'DRIP' || v === 'GOTEO') return 'DRIP';
  return 'NO';
};

function parseHojaEstablecimientos(
  sheet: XLSX.WorkSheet | undefined,
  errores: string[]
): FilaEstablecimiento[] {
  if (!sheet) return [];

  const rows = XLSX.utils
    .sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    .map(normalizarFila);
  const resultado: FilaEstablecimiento[] = [];

  rows.forEach((row, idx) => {
    const nombre = leerCelda(
      row,
      'nombre_establecimiento',
      'nombre de establecimiento',
      'nombre',
      'establecimiento'
    );
    const zona = leerCelda(
      row,
      'zona_agroecologica',
      'zona agroecologica',
      'zona',
      'region'
    );
    const empresa = leerCelda(row, 'nombre_empresa', 'nombre de empresa', 'empresa');
    const departamento = leerCelda(row, 'departamento');
    const provincia = leerCelda(row, 'provincia');

    if (!nombre && !zona && !empresa && !departamento && !provincia) return;
    if (!nombre) {
      errores.push(`Establecimientos fila ${idx + 2}: falta el nombre del establecimiento.`);
      return;
    }
    resultado.push({
      nombre,
      zona: zona || 'Sin especificar',
      ...(empresa ? { empresa } : {}),
      ...(departamento ? { departamento } : {}),
      ...(provincia ? { provincia } : {}),
    });
  });

  return resultado;
}

function parseHojaLotes(sheet: XLSX.WorkSheet | undefined, errores: string[]): FilaLote[] {
  if (!sheet) return [];

  const rows = XLSX.utils
    .sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    .map(normalizarFila);
  const resultado: FilaLote[] = [];

  rows.forEach((row, idx) => {
    const establecimiento = leerCelda(
      row,
      'nombre_establecimiento',
      'nombre de establecimiento',
      'establecimiento',
      'establecimiento_nombre'
    );
    const nombre = leerCelda(
      row,
      'nombre_de_lote',
      'nombre de lote',
      'nombre_lote',
      'nombre',
      'lote'
    );
    const superficieRaw = leerCelda(
      row,
      'superficie_legal_ha',
      'superficie legal ha',
      'superficie_ha',
      'superficie',
      'ha'
    );
    if (!establecimiento && !nombre && !superficieRaw) return;

    const superficie = parseFloat(superficieRaw.replace(',', '.'));
    if (!establecimiento) {
      errores.push(`Lotes fila ${idx + 2}: falta el nombre del establecimiento.`);
      return;
    }
    if (!nombre) {
      errores.push(`Lotes fila ${idx + 2}: falta el nombre del lote.`);
      return;
    }
    if (isNaN(superficie) || superficie <= 0) {
      errores.push(
        `Lotes fila ${idx + 2}: superficie legal inválida. Usá la superficie catastral/legal del lote.`
      );
      return;
    }

    const empresa = leerCelda(row, 'empresa', 'nombre_empresa');
    const regionLegacy = leerCelda(row, 'region', 'region_agroecologica');

    resultado.push({
      establecimiento,
      nombre,
      superficieHa: superficie,
      riegoInstalado: parseRiego(leerCelda(row, 'riego', 'riego_instalado')),
      ...(regionLegacy ? { regionAgroecologica: regionLegacy } : {}),
      ...(empresa ? { empresa } : {}),
    });
  });

  return resultado;
}

export async function parsearExcelEstructura(file: File): Promise<DatosImportacion> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const errores: string[] = [];

  const hojaEst =
    workbook.Sheets['Establecimientos'] ??
    workbook.Sheets[workbook.SheetNames.find((n) => /establecimiento/i.test(n)) ?? ''];
  const hojaLotes =
    workbook.Sheets['Lotes'] ??
    workbook.Sheets[workbook.SheetNames.find((n) => /lote/i.test(n)) ?? ''];

  const establecimientos = parseHojaEstablecimientos(hojaEst, errores);
  const lotes = parseHojaLotes(hojaLotes, errores);

  if (establecimientos.length === 0 && lotes.length === 0) {
    errores.push('No se encontraron datos en las hojas Establecimientos o Lotes.');
  }

  return { establecimientos, lotes, errores };
}

export function validarEmpresaEnLotes(lotes: FilaLote[], empresaNombre: string): string[] {
  const advertencias: string[] = [];
  const esperado = empresaNombre.trim().toLowerCase();
  if (!esperado) return advertencias;

  lotes.forEach((lote, idx) => {
    if (lote.empresa && lote.empresa.trim().toLowerCase() !== esperado) {
      advertencias.push(
        `Lotes fila ${idx + 2}: la columna empresa "${lote.empresa}" no coincide con "${empresaNombre}".`
      );
    }
  });
  return advertencias;
}

export function validarEmpresaEnEstablecimientos(
  establecimientos: FilaEstablecimiento[],
  empresaNombre: string
): string[] {
  const advertencias: string[] = [];
  const esperado = empresaNombre.trim().toLowerCase();
  if (!esperado) return advertencias;

  establecimientos.forEach((est, idx) => {
    if (est.empresa && est.empresa.trim().toLowerCase() !== esperado) {
      advertencias.push(
        `Establecimientos fila ${idx + 2}: la empresa "${est.empresa}" no coincide con "${empresaNombre}".`
      );
    }
  });
  return advertencias;
}

export function descargarPlantillaEstructura(empresaNombre?: string): void {
  const wb = XLSX.utils.book_new();
  const empresa = empresaNombre ?? 'Mi Empresa';

  const wsInst = XLSX.utils.aoa_to_sheet([
    ['Guía rápida — Estructura (establecimientos y lotes)'],
    [''],
    ['1. Hoja Establecimientos: una fila por finca/campo.'],
    ['2. Columnas: Nombre empresa, Nombre establecimiento, Zona agroecologica, Departamento, Provincia.'],
    ['3. Hoja Lotes: una fila por parcela. El nombre del establecimiento debe coincidir exactamente con la hoja anterior.'],
    ['4. Columnas Lotes: Nombre establecimiento, Nombre de lote, Superficie legal ha, Riego (opcional: NO / SI / DRIP).'],
    [''],
    ['SUPERFICIE LEGAL (importante)'],
    [
      'Superficie legal ha = superficie catastral / legal del lote (lo que figura en el padrón o título).',
    ],
    [
      'NO es la superficie cultivada de caña. La superficie de cultivo se carga después, en cada cañaveral.',
    ],
    [
      'Si definís bien las ha legales del lote, el sistema controla que la suma de cañaverales no las supere y te ahorra errores después.',
    ],
    [''],
    ['POLÍGONOS (mapas)'],
    [
      'Los polígonos KMZ/GeoJSON de lotes y cañaverales se cargan en la app (editar lote o cañaveral), no en este Excel.',
    ],
    ...(empresaNombre ? [['', `Empresa activa: ${empresaNombre}`]] : []),
  ]);
  XLSX.utils.book_append_sheet(wb, wsInst, 'Instrucciones');

  const wsEst = XLSX.utils.aoa_to_sheet([
    [
      'Nombre empresa',
      'Nombre establecimiento',
      'Zona agroecologica',
      'Departamento',
      'Provincia',
    ],
    [empresa, 'Estancia La Esperanza', 'Zona Cañera Tucumán', 'Cruz Alta', 'Tucumán'],
    [empresa, 'Campo Sur', 'Subhúmeda', 'Leales', 'Tucumán'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsEst, 'Establecimientos');

  const wsLotes = XLSX.utils.aoa_to_sheet([
    ['Nombre establecimiento', 'Nombre de lote', 'Superficie legal ha', 'Riego'],
    ['Estancia La Esperanza', 'Lote Norte', 45.5, 'NO'],
    ['Estancia La Esperanza', 'Lote Sur', 32, 'DRIP'],
    ['Campo Sur', 'Lote 1', 28, 'NO'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsLotes, 'Lotes');

  XLSX.writeFile(wb, 'cana-data-estructura-plantilla.xlsx');
}
