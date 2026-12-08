import { Timestamp } from 'firebase/firestore';
import { establecimientoService } from '../services/establecimientoService';
import { loteService } from '../services/loteService';
import { cañaveralService } from '../services/cañaveralService';
import { tareaCañaveralService } from '../services/tareaCañaveralService';
import { zafrasCerradasDesdePlantacion } from './edadCañaveral';
import { dateFromISO } from './fechaLocal';
import { MetaUsuarioTarea } from './historialTarea';
import { validarNuevaSuperficieCañaveral } from './superficieLote';
import {
  DatosImportacionCañaverales,
  FilaDescartadaImportacion,
} from './importarCañaverales';

export interface ResultadoImportacionCañaverales {
  creados: number;
  tareas: number;
  errores: string[];
  importados: string[];
  descartadas: FilaDescartadaImportacion[];
  totalFilasLeidas: number;
}

export async function ejecutarImportacionCañaverales(
  uid: string,
  prodId: string,
  datos: DatosImportacionCañaverales,
  usuario?: MetaUsuarioTarea
): Promise<ResultadoImportacionCañaverales> {
  const establecimientos = await establecimientoService.getEstablecimientos(uid, prodId);
  const errores = [...datos.errores];
  const descartadas = [...datos.descartadas];
  const importados: string[] = [];
  let creados = 0;
  let tareas = 0;

  const superficiePendiente = new Map<string, number>();

  const descartarFila = (
    fila: { filaExcel: number; establecimiento: string; lote: string; nombre: string },
    motivo: string
  ) => {
    descartadas.push({
      fila: fila.filaExcel,
      motivo,
      establecimiento: fila.establecimiento,
      lote: fila.lote,
      nombre: fila.nombre,
    });
    errores.push(`Fila ${fila.filaExcel} (${fila.nombre}): ${motivo}`);
  };

  for (const fila of datos.filas) {
    const est = establecimientos.find(
      (e) => e.nombre.trim().toLowerCase() === fila.establecimiento.trim().toLowerCase()
    );
    if (!est) {
      descartarFila(fila, `no se encontró el establecimiento "${fila.establecimiento}".`);
      continue;
    }

    const lotes = await loteService.getLotesByEstablecimiento(uid, prodId, est.id);
    const lote = lotes.find((l) => l.nombre.trim().toLowerCase() === fila.lote.trim().toLowerCase());
    if (!lote) {
      descartarFila(fila, `no se encontró el lote "${fila.lote}" en "${fila.establecimiento}".`);
      continue;
    }

    const loteKey = `${est.id}:${lote.id}`;
    const cañaveralesExistentes = await cañaveralService.getCañaverales(uid, prodId, est.id, lote.id);
    const pendiente = superficiePendiente.get(loteKey) ?? 0;
    const conPendiente =
      pendiente > 0
        ? [
            ...cañaveralesExistentes,
            { id: '__batch__', superficieHa: pendiente, activo: true as const },
          ]
        : cañaveralesExistentes;
    const { valido, plantadoActual, libreDisponible } = validarNuevaSuperficieCañaveral(
      lote.superficieTotalHa,
      conPendiente,
      fila.superficieHa
    );

    if (!valido) {
      const motivo =
        plantadoActual > 0.001
          ? `superficie insuficiente en el lote: legal ${lote.superficieTotalHa} ha, ya ocupadas ${plantadoActual.toFixed(2)} ha (quedan ${libreDisponible.toFixed(2)} ha libres) e intentás agregar ${fila.superficieHa} ha.`
          : `superficie insuficiente en el lote: legal ${lote.superficieTotalHa} ha e intentás agregar ${fila.superficieHa} ha.`;
      descartarFila(fila, motivo);
      continue;
    }

    superficiePendiente.set(loteKey, pendiente + fila.superficieHa);

    try {
      const fechaPlantacionDate = dateFromISO(fila.fechaPlantacion);
      const fechaPlantacion = Timestamp.fromDate(fechaPlantacionDate);
      const zafrasCerradasInicial = zafrasCerradasDesdePlantacion(fechaPlantacionDate);
      const costoPlantacionUsdHa = fila.costoPlantacionUsdHa ?? 0;

      const cañaveral = await cañaveralService.createCañaveral(uid, prodId, est.id, lote.id, {
        nombre: fila.nombre.trim(),
        variedad: fila.variedad.trim(),
        superficieHa: fila.superficieHa,
        fechaPlantacion,
        fechaDescepe: null,
        zafrasCerradasInicial,
      });

      await tareaCañaveralService.createTarea(
        uid,
        { prodId, estId: est.id, loteId: lote.id, cañaveralId: cañaveral.id },
        {
          tipo: 'PLANTACION',
          nombre: 'Plantación',
          superficieHa: fila.superficieHa,
          insumos: [],
          costoManoObraHa: costoPlantacionUsdHa,
          costoMaquinariaHa: 0,
          costoContratistaHa: 0,
          fechaEjecucion: fechaPlantacion,
          notas: fila.notas,
          detalleCreacion: `Tarea creada automáticamente al importar el cañaveral "${fila.nombre}" desde Excel.`,
        },
        usuario
      );

      creados++;
      tareas++;
      importados.push(
        `${fila.nombre} · ${fila.lote} · ${fila.establecimiento} (${fila.superficieHa} ha)`
      );
    } catch (err) {
      superficiePendiente.set(loteKey, pendiente);
      const msg = err instanceof Error ? err.message : 'Error al crear el cañaveral.';
      descartarFila(fila, msg);
    }
  }

  return {
    creados,
    tareas,
    errores,
    importados,
    descartadas,
    totalFilasLeidas: datos.totalFilasLeidas,
  };
}