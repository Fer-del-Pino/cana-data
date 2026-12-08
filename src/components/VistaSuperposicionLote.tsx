import React from 'react';
import { GeoJSONPolygon, CañaveralMVP } from '../types';
import { calcularResumenSuperficie } from '../lib/superficieLote';
import { MapaPoligono, PoligonoCañaveralMapa } from './MapaPoligono';
import { ResumenSuperficiePlantada } from './ResumenSuperficiePlantada';
import { BotonCompartirUbicacion } from './BotonCompartirUbicacion';
import { centroPoligono } from '../lib/googleMaps';

interface VistaSuperposicionLoteProps {
  loteNombre: string;
  superficieTotalHa: number;
  poligonoLote?: GeoJSONPolygon;
  cañaverales: CañaveralMVP[];
  latitud?: number;
  longitud?: number;
  height?: string;
  compact?: boolean;
  mostrarCompartir?: boolean;
}

export const VistaSuperposicionLote: React.FC<VistaSuperposicionLoteProps> = ({
  loteNombre,
  superficieTotalHa,
  poligonoLote,
  cañaverales,
  latitud = 0,
  longitud = 0,
  height = '360px',
  compact = false,
  mostrarCompartir = true,
}) => {
  const resumen = calcularResumenSuperficie(superficieTotalHa, cañaverales);

  const poligonosCañaverales: PoligonoCañaveralMapa[] = cañaverales
    .filter((c) => c.poligono)
    .map((c) => ({
      nombre: c.nombre,
      variedad: `${c.variedad} · ${c.superficieHa.toFixed(1)} ha`,
      poligono: c.poligono!,
    }));

  const tieneMapa = Boolean(poligonoLote) || poligonosCañaverales.length > 0;

  const ubicacion = poligonoLote
    ? centroPoligono(poligonoLote)
    : { lat: latitud, lng: longitud };
  const tieneUbicacion = ubicacion.lat !== 0 || ubicacion.lng !== 0;

  return (
    <div className="space-y-4">
      <ResumenSuperficiePlantada resumen={resumen} compact={compact} mostrarLeyenda={!compact} />

      {cañaverales.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {cañaverales.map((c, idx) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-850 bg-background px-3 py-1.5 text-xs text-gray-300"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{
                  backgroundColor:
                    ['#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#ef4444'][idx % 5],
                }}
              />
              {c.nombre} · {c.variedad} · {c.superficieHa.toFixed(1)} ha
            </span>
          ))}
        </div>
      )}

      {tieneMapa && (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-gray-400">
              Límite del lote (gris) · Cañaverales plantados (colores)
            </p>
            {mostrarCompartir && tieneUbicacion && (
              <BotonCompartirUbicacion
                lat={ubicacion.lat}
                lng={ubicacion.lng}
                label={loteNombre}
                variant="ghost"
                className="text-xs"
              />
            )}
          </div>
          <MapaPoligono
            poligonoLote={poligonoLote}
            poligonosCañaverales={poligonosCañaverales}
            height={height}
            mostrarLeyenda
            scrollWheelZoom
          />
        </div>
      )}

      {!tieneMapa && cañaverales.length > 0 && (
        <p className="text-xs text-gray-500">
          Cargá polígonos en el lote y cañaverales para ver la superposición en el mapa satelital.
        </p>
      )}
    </div>
  );
};