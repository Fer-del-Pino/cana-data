import * as XLSX from 'xlsx';
import { nombreCañaveralSugerido } from './nombreCañaveral';

export interface FilaCañaveral {
  filaExcel: number;
  establecimiento: string;
  lote: string;
  nombre: string;
  variedad: string;
  superficieHa: number;
  fechaPlantacion: string;
  /** Costo de plantación USD/ha (opcional) → se aplica a la tarea de plantación */
  costoPlantacionUsdHa?: number;
  notas?: string;
}

export interface FilaDescartadaImportacion {
  fila: number;
  motivo: string;
  establecimiento?: string;
  lote?: string;
  nombre?: string;
}

export interface DatosImportacionCañaverales {
  filas: FilaCañaveral[];
  errores: string[];
  descartadas: FilaDescartadaImportacion[];
  totalFilasLeidas: number;
}

export interface LotePlantillaCañaveral {
  establecimiento: string;
  lote: string;
  superficieLegalHa: number;
  superficieOcupadaHa: number;
  superficieLibreHa: number;
  cantidadCañaverales: number;
  detalleCañaverales?: string;
}

const notasLotePlantilla = (l: LotePlantillaCañaveral): string => {
  const partes = [
    `Legal: ${l.superficieLegalHa} ha`,
    `Ocupado: ${l.superficieOcupadaHa} ha`,
    `Libre: ${l.superficieLibreHa} ha`,
  ];
  if (l.cantidadCañaverales > 0) {
    partes.push(`${l.cantidadCañaverales} cañaveral(es) ya cargado(s)`);
    if (l.detalleCañaverales) partes.push(l.detalleCañaverales);
  }
  if (l.superficieLibreHa <= 0.001) {
    partes.push('SIN ESPACIO para más cañaverales');
  }
  return partes.join(' · ');
};

const normalizarClave = (key: string) =>
  key
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');

/** sheet_to_json deja cabeceras legibles; unificamos a snake_case para leer celdas. */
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

const leerValorCelda = (row: Record<string, unknown>, ...keys: string[]): unknown => {
  for (const key of keys) {
    const val = row[normalizarClave(key)];
    if (val != null && String(val).trim() !== '') return val;
  }
  return '';
};

const formatFechaLocal = (y: number, m: number, d: number): string =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const parseSerialExcel = (serial: number): string | null => {
  if (serial <= 0 || serial >= 100000) return null;
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed?.y) return null;
  return formatFechaLocal(parsed.y, parsed.m, parsed.d);
};

const parseFecha = (raw: unknown, fila: number, errores: string[]): string | null => {
  if (raw == null || raw === '') return null;

  if (typeof raw === 'number') {
    if (raw > 1e12) {
      errores.push(
        `Fila ${fila}: fecha inválida (número demasiado grande). Usá formato fecha en Excel o YYYY-MM-DD.`
      );
      return null;
    }
    const desdeSerial = parseSerialExcel(raw);
    if (desdeSerial) return desdeSerial;
  }

  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return formatFechaLocal(raw.getFullYear(), raw.getMonth() + 1, raw.getDate());
  }

  const str = String(raw).trim();
  if (!str) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const [, day, month, year] = dmy;
    return formatFechaLocal(parseInt(year, 10), parseInt(month, 10), parseInt(day, 10));
  }

  const serial = parseFloat(str.replace(',', '.'));
  if (!isNaN(serial) && /^[\d.,]+$/.test(str)) {
    const desdeSerial = parseSerialExcel(serial);
    if (desdeSerial) return desdeSerial;
  }

  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return formatFechaLocal(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  errores.push(`Fila ${fila}: fecha inválida "${str}" (usá YYYY-MM-DD o formato fecha en Excel).`);
  return null;
};

function parseHojaCañaverales(
  sheet: XLSX.WorkSheet | undefined,
  errores: string[],
  descartadas: FilaDescartadaImportacion[]
): FilaCañaveral[] {
  if (!sheet) return [];

  const rows = XLSX.utils
    .sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    .map(normalizarFila);
  const resultado: FilaCañaveral[] = [];

  const descartar = (
    filaNum: number,
    motivo: string,
    row: { establecimiento: string; lote: string; nombre: string }
  ) => {
    descartadas.push({
      fila: filaNum,
      motivo,
      establecimiento: row.establecimiento || undefined,
      lote: row.lote || undefined,
      nombre: row.nombre || undefined,
    });
    errores.push(`Fila ${filaNum}: ${motivo}`);
  };

  rows.forEach((row, idx) => {
    const establecimiento = leerCelda(
      row,
      'nombre_establecimiento',
      'nombre de establecimiento',
      'establecimiento',
      'establecimiento_nombre'
    );
    const lote = leerCelda(
      row,
      'nombre_de_lote',
      'nombre de lote',
      'lote',
      'nombre_lote',
      'lote_nombre'
    );
    let nombre = leerCelda(
      row,
      'nombre_de_canaveral',
      'nombre de canaveral',
      'nombre_cañaveral',
      'nombre de cañaveral',
      'nombre',
      'cañaveral'
    );
    const variedad = leerCelda(row, 'variedad');
    const superficieRaw = leerCelda(
      row,
      'superficie_cultivo_ha',
      'superficie cultivo ha',
      'superficie_ha',
      'superficie',
      'ha'
    );
    const fechaPlantacionRaw = leerValorCelda(
      row,
      'fecha_plantacion',
      'fecha plantacion',
      'plantacion'
    );
    const costoRaw = leerCelda(
      row,
      'costo_plantacion_usd_ha',
      'costo plantacion usd/ha',
      'costo_plantacion_usd/ha',
      'costo plantacion'
    );

    // Fila vacía o solo plantilla (est/lote prellenados sin datos de caña)
    const sinDatosCaña =
      !nombre && !variedad && !superficieRaw && !fechaPlantacionRaw && !costoRaw;
    if ((!establecimiento && !lote && sinDatosCaña) || (establecimiento && lote && sinDatosCaña)) {
      return;
    }

    const filaNum = idx + 2;
    const ctx = { establecimiento, lote, nombre };

    if (!establecimiento) {
      descartar(filaNum, 'falta el nombre del establecimiento.', ctx);
      return;
    }
    if (!lote) {
      descartar(filaNum, 'falta el nombre del lote.', ctx);
      return;
    }

    const superficie = parseFloat(String(superficieRaw).replace(',', '.'));
    if (!superficieRaw || isNaN(superficie) || superficie <= 0) {
      descartar(filaNum, 'superficie de cultivo inválida o vacía.', ctx);
      return;
    }

    const fechaPlantacion = parseFecha(fechaPlantacionRaw, filaNum, errores);
    if (!fechaPlantacion) {
      if (!fechaPlantacionRaw) {
        descartar(filaNum, 'falta la fecha de plantación.', ctx);
      } else {
        descartadas.push({
          fila: filaNum,
          motivo: 'fecha de plantación inválida.',
          ...ctx,
        });
      }
      return;
    }

    const variedadFinal = variedad || 'Sin especificar';
    if (!nombre) {
      nombre = nombreCañaveralSugerido(lote, variedadFinal, fechaPlantacion);
    }

    let costoPlantacionUsdHa: number | undefined;
    if (costoRaw) {
      const n = parseFloat(costoRaw.replace(',', '.'));
      if (!isNaN(n) && n >= 0) costoPlantacionUsdHa = n;
    }

    resultado.push({
      filaExcel: filaNum,
      establecimiento,
      lote,
      nombre,
      variedad: variedadFinal,
      superficieHa: superficie,
      fechaPlantacion,
      costoPlantacionUsdHa,
      notas: leerCelda(row, 'notas') || undefined,
    });
  });

  return resultado;
}

export async function parsearExcelCañaverales(file: File): Promise<DatosImportacionCañaverales> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const errores: string[] = [];
  const descartadas: FilaDescartadaImportacion[] = [];

  const hoja =
    workbook.Sheets['Cañaverales'] ??
    workbook.Sheets[workbook.SheetNames.find((n) => /cañaveral|canaveral/i.test(n)) ?? ''];

  const filas = parseHojaCañaverales(hoja, errores, descartadas);
  const totalFilasLeidas = filas.length + descartadas.length;

  if (totalFilasLeidas === 0) {
    errores.push('No se encontraron filas con datos en la hoja Cañaverales.');
  }

  return { filas, errores, descartadas, totalFilasLeidas };
}

export function descargarPlantillaCañaverales(
  lotes: LotePlantillaCañaveral[],
  empresaNombre?: string
): void {
  const wb = XLSX.utils.book_new();

  const wsInst = XLSX.utils.aoa_to_sheet([
    ['Guía rápida — Cañaverales'],
    [''],
    ['1. Cada fila es un cañaveral ACTIVO dentro de un lote existente (no cargues descepados aquí).'],
    ['2. Podés cargar VARIOS cañaverales en el mismo lote: duplicá la fila y completá cada uno.'],
    ['3. Nombre de cañaveral es OPCIONAL: si lo dejás vacío, se arma como "lote + variedad + año plantación".'],
    ['4. Superficie cultivo ha = ha de caña de este cañaveral (no la superficie legal del lote).'],
    ['5. La suma de superficies de cultivo no puede superar la superficie legal del lote.'],
    ['6. Fecha plantacion: YYYY-MM-DD o celda fecha en Excel. La edad (Planta/Soca) se calcula sola según la fecha (plantaciones viejas = primera zafra en Soca N).'],
    ['7. Costo plantacion USD/ha es opcional (sirve para cálculos económicos).'],
    ['8. La columna de referencia del lote (notas) muestra ha legales, ocupadas y libres.'],
    ['9. Revisá la hoja "Estado lotes". Borrá filas de lotes que no uses.'],
    ['10. Polígonos KMZ del cañaveral: se cargan después en la app (editar cañaveral).'],
    ...(empresaNombre ? [['', `Empresa: ${empresaNombre}`]] : []),
  ]);
  XLSX.utils.book_append_sheet(wb, wsInst, 'Instrucciones');

  const headers = [
    'Nombre establecimiento',
    'Nombre de lote',
    'Nombre de cañaveral',
    'Variedad',
    'Superficie cultivo ha',
    'Fecha plantacion',
    'Costo plantacion USD/ha',
    'Notas',
  ];

  const filasDatos: (string | number)[][] = [];
  if (lotes.length > 0) {
    for (const l of lotes) {
      filasDatos.push([
        l.establecimiento,
        l.lote,
        '',
        '',
        '',
        '',
        '',
        notasLotePlantilla(l),
      ]);
      if (l.superficieLibreHa > 0.001) {
        filasDatos.push([
          l.establecimiento,
          l.lote,
          '',
          '',
          '',
          '',
          '',
          'Fila adicional — otro cañaveral en el mismo lote (duplicá si necesitás más)',
        ]);
      }
    }
  } else {
    filasDatos.push([
      'Estancia La Esperanza',
      'Lote Norte',
      '',
      'TUC 95-10',
      22.5,
      '2022-06-01',
      '',
      'Legal: 50 ha · Ocupado: 0 ha · Libre: 50 ha · Nombre vacío → "Lote Norte TUC 95-10 2022"',
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet([headers, ...filasDatos]);
  XLSX.utils.book_append_sheet(wb, ws, 'Cañaverales');

  const wsEstado = XLSX.utils.aoa_to_sheet([
    [
      'Nombre establecimiento',
      'Nombre de lote',
      'Superficie legal ha',
      'Superficie ocupada ha',
      'Superficie libre ha',
      'Cañaverales cargados',
      'Detalle',
    ],
    ...(lotes.length > 0
      ? lotes.map((l) => [
          l.establecimiento,
          l.lote,
          l.superficieLegalHa,
          l.superficieOcupadaHa,
          l.superficieLibreHa,
          l.cantidadCañaverales,
          l.detalleCañaverales ?? '',
        ])
      : []),
  ]);
  XLSX.utils.book_append_sheet(wb, wsEstado, 'Estado lotes');

  XLSX.writeFile(wb, 'cana-data-cañaverales-plantilla.xlsx');
}
