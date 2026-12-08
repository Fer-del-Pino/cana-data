import React, { useState } from 'react';
import { MapPin, Upload, X } from 'lucide-react';
import { leerPoligonoDesdeArchivo } from '../lib/geojson';
import { mensajeError, mensajes } from '../lib/mensajes';
import { GeoJSONPolygon } from '../types';
import { MapaPoligono } from './MapaPoligono';

interface CargadorPoligonoProps {
  label?: string;
  ayuda?: string;
  poligono?: GeoJSONPolygon;
  onChange: (poligono: GeoJSONPolygon | undefined) => void;
  heightMapa?: string;
  tipoCapa?: 'ESTABLECIMIENTO' | 'LOTE' | 'CAÑAVERAL';
  nombreCapa?: string;
}

export const CargadorPoligono: React.FC<CargadorPoligonoProps> = ({
  label = 'Polígono (GeoJSON / KMZ / KML)',
  ayuda = 'Subí un archivo .geojson, .json, .kmz o .kml con el contorno.',
  poligono,
  onChange,
  heightMapa = '240px',
  tipoCapa = 'LOTE',
  nombreCapa = 'Polígono',
}) => {
  const [error, setError] = useState<string | null>(null);

  const handleArchivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      const poly = await leerPoligonoDesdeArchivo(file);
      onChange(poly);
    } catch (err) {
      setError(mensajeError(err, mensajes.pantallas.errorLeerArchivo));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="label flex items-center gap-2">
          <MapPin className="h-4 w-4 text-accent" />
          {label}
        </label>
        <p className="mb-2 text-xs text-gray-500">{ayuda}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2 text-sm text-accent hover:bg-accent/20">
            <Upload className="h-4 w-4" />
            {poligono ? 'Reemplazar archivo' : 'Cargar archivo'}
            <input
              type="file"
              accept=".geojson,.json,.kmz,.kml"
              onChange={handleArchivo}
              className="hidden"
            />
          </label>
          {poligono && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-850 px-3 py-2 text-sm text-gray-400 hover:text-white"
            >
              <X className="h-4 w-4" />
              Quitar
            </button>
          )}
          {poligono && (
            <span className="text-xs text-success">Polígono cargado</span>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>
      {poligono && (
        <MapaPoligono
          capas={[
            {
              id: 'preview',
              tipo: tipoCapa,
              nombre: nombreCapa,
              poligono,
            },
          ]}
          height={heightMapa}
          mostrarLeyenda={false}
        />
      )}
    </div>
  );
};
