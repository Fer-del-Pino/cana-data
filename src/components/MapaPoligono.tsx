import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Polygon, Popup, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GeoJSONPolygon } from '../types';
import { geoToLatLng } from '../lib/geojson';

export type CapaMapaTipo = 'ESTABLECIMIENTO' | 'LOTE' | 'CAÑAVERAL';

export interface CapaMapa {
  id: string;
  tipo: CapaMapaTipo;
  nombre: string;
  subtitulo?: string;
  poligono: GeoJSONPolygon;
  color?: string;
  /** Ruta interna para navegar al hacer clic */
  to?: string;
}

/** Compat: forma anterior de capas de cañaveral */
export interface PoligonoCañaveralMapa {
  nombre: string;
  variedad: string;
  poligono: GeoJSONPolygon;
  color?: string;
  id?: string;
  to?: string;
}

interface MapaPoligonoProps {
  capas?: CapaMapa[];
  /** @deprecated preferí capas */
  poligonoLote?: GeoJSONPolygon;
  /** @deprecated preferí capas */
  poligonosCañaverales?: Array<{
    nombre: string;
    variedad: string;
    poligono: GeoJSONPolygon;
    color?: string;
    id?: string;
    to?: string;
  }>;
  className?: string;
  height?: string;
  mostrarLeyenda?: boolean;
  scrollWheelZoom?: boolean;
  /** Estilo base satélite + etiquetas */
  estilo?: 'satelite' | 'calles';
}

const COLORES = {
  ESTABLECIMIENTO: '#38bdf8',
  LOTE: '#9ca3af',
  CAÑAVERAL: ['#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#ef4444', '#14b8a6'],
};

const FitBounds: React.FC<{ positions: [number, number][][] }> = ({ positions }) => {
  const map = useMap();

  useEffect(() => {
    const all = positions.flat();
    if (all.length === 0) return;
    map.fitBounds(L.latLngBounds(all), { padding: [32, 32], maxZoom: 17 });
  }, [map, positions]);

  return null;
};

const NavigateOnClick: React.FC<{ to?: string; children: React.ReactNode }> = ({
  to,
  children,
}) => {
  const navigate = useNavigate();
  if (!to) return <>{children}</>;
  return (
    <button
      type="button"
      className="mt-1 text-xs font-medium text-sky-400 underline hover:text-sky-300"
      onClick={() => navigate(to)}
    >
      {children}
    </button>
  );
};

export const MapaPoligono: React.FC<MapaPoligonoProps> = ({
  capas: capasProp,
  poligonoLote,
  poligonosCañaverales = [],
  className = '',
  height = '420px',
  mostrarLeyenda = true,
  scrollWheelZoom = true,
  estilo = 'satelite',
}) => {
  const capas: CapaMapa[] = useMemo(() => {
    if (capasProp && capasProp.length > 0) return capasProp;
    const legacy: CapaMapa[] = [];
    if (poligonoLote) {
      legacy.push({
        id: 'lote',
        tipo: 'LOTE',
        nombre: 'Límite del lote',
        poligono: poligonoLote,
        color: COLORES.LOTE,
      });
    }
    poligonosCañaverales.forEach((c, idx) => {
      legacy.push({
        id: c.id ?? `cana-${idx}`,
        tipo: 'CAÑAVERAL',
        nombre: c.nombre,
        subtitulo: c.variedad,
        poligono: c.poligono,
        color: c.color ?? COLORES.CAÑAVERAL[idx % COLORES.CAÑAVERAL.length],
        to: c.to,
      });
    });
    return legacy;
  }, [capasProp, poligonoLote, poligonosCañaverales]);

  const allPositions = capas.map((c) => geoToLatLng(c.poligono));
  if (allPositions.length === 0) return null;

  const center = allPositions[0][0] ?? [-26.8, -65.2];

  const tilePrimary =
    estilo === 'calles'
      ? {
          url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; OpenStreetMap',
        }
      : {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: 'Tiles &copy; Esri',
        };

  return (
    <div className={className}>
      <div
        className="overflow-hidden rounded-xl border border-gray-850 shadow-lg shadow-black/30"
        style={{ height }}
      >
        <MapContainer
          center={center}
          zoom={14}
          scrollWheelZoom={scrollWheelZoom}
          className="h-full w-full z-0"
          style={{ background: '#1a1a2e' }}
        >
          <TileLayer attribution={tilePrimary.attribution} url={tilePrimary.url} />
          {estilo === 'satelite' && (
            <TileLayer
              attribution="&copy; Esri"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            />
          )}
          <FitBounds positions={allPositions} />
          {capas.map((capa, idx) => {
            const color =
              capa.color ??
              (capa.tipo === 'ESTABLECIMIENTO'
                ? COLORES.ESTABLECIMIENTO
                : capa.tipo === 'LOTE'
                  ? COLORES.LOTE
                  : COLORES.CAÑAVERAL[idx % COLORES.CAÑAVERAL.length]);
            const fillOpacity =
              capa.tipo === 'ESTABLECIMIENTO' ? 0.12 : capa.tipo === 'LOTE' ? 0.2 : 0.45;
            return (
              <Polygon
                key={capa.id}
                positions={geoToLatLng(capa.poligono)}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity,
                  weight: capa.tipo === 'CAÑAVERAL' ? 2 : 2.5,
                  dashArray: capa.tipo === 'ESTABLECIMIENTO' ? '6 4' : undefined,
                }}
              >
                <Popup>
                  <div className="min-w-[140px] text-sm">
                    <p className="font-semibold text-gray-900">{capa.nombre}</p>
                    {capa.subtitulo && (
                      <p className="text-xs text-gray-600">{capa.subtitulo}</p>
                    )}
                    <p className="mt-0.5 text-[10px] uppercase tracking-wide text-gray-400">
                      {capa.tipo === 'ESTABLECIMIENTO'
                        ? 'Establecimiento'
                        : capa.tipo === 'LOTE'
                          ? 'Lote'
                          : 'Cañaveral'}
                    </p>
                    {capa.to && (
                      <NavigateOnClick to={capa.to}>Abrir ficha →</NavigateOnClick>
                    )}
                  </div>
                </Popup>
              </Polygon>
            );
          })}
        </MapContainer>
      </div>
      {mostrarLeyenda && (
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-400">
          {capas.map((c, idx) => {
            const color =
              c.color ??
              (c.tipo === 'ESTABLECIMIENTO'
                ? COLORES.ESTABLECIMIENTO
                : c.tipo === 'LOTE'
                  ? COLORES.LOTE
                  : COLORES.CAÑAVERAL[idx % COLORES.CAÑAVERAL.length]);
            return (
              <span key={c.id} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                {c.nombre}
                {c.subtitulo ? ` · ${c.subtitulo}` : ''}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
