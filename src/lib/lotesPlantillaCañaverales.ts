import { estructuraService } from '../services/estructuraService';
import { cañaveralService } from '../services/cañaveralService';
import { LotePlantillaCañaveral } from './importarCañaverales';

export async function lotesParaPlantillaCañaverales(
  uid: string,
  prodId: string
): Promise<LotePlantillaCañaveral[]> {
  const lotes = await estructuraService.getLotesConEstablecimiento(uid, prodId);

  const resultado: LotePlantillaCañaveral[] = [];

  for (const lote of lotes) {
    const cañaverales = await cañaveralService.getCañaverales(
      uid,
      prodId,
      lote.establecimientoId,
      lote.id
    );
    const activos = cañaverales.filter((c) => c.activo !== false);
    const detalle =
      activos.length > 0
        ? activos.map((c) => `${c.nombre} ${c.superficieHa} ha`).join(', ')
        : undefined;

    resultado.push({
      establecimiento: lote.estNombre,
      lote: lote.nombre,
      superficieLegalHa: lote.superficieTotalHa,
      superficieOcupadaHa: lote.plantadoHa,
      superficieLibreHa: lote.libreHa,
      cantidadCañaverales: activos.length,
      detalleCañaverales: detalle,
    });
  }

  return resultado.sort((a, b) =>
    `${a.establecimiento} ${a.lote}`.localeCompare(`${b.establecimiento} ${b.lote}`)
  );
}