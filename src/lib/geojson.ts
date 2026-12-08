import { mensajes } from './mensajes';
import { GeoJSONPolygon } from '../types';

type GeoJSONGeometry = {
  type?: string;
  coordinates?: number[][][] | number[][][][];
};

function asPolygon(geometry: GeoJSONGeometry): GeoJSONPolygon {
  if (geometry.type === 'Polygon' && geometry.coordinates?.length) {
    return { type: 'Polygon', coordinates: geometry.coordinates as number[][][] };
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates?.[0])) {
    // Tomamos el primer polígono del multipolygon
    const first = (geometry.coordinates as number[][][][])[0];
    if (first?.length) {
      return { type: 'Polygon', coordinates: first };
    }
  }
  throw new Error(mensajes.archivos.poligonoInvalido);
}

export function parseGeoJSONFile(content: string): GeoJSONPolygon {
  const parsed = JSON.parse(content) as {
    type?: string;
    geometry?: GeoJSONGeometry;
    features?: Array<{ geometry?: GeoJSONGeometry }>;
  };

  let geometry: GeoJSONGeometry = parsed;
  if (parsed.type === 'Feature' && parsed.geometry) {
    geometry = parsed.geometry;
  } else if (parsed.type === 'FeatureCollection' && parsed.features?.length) {
    // Preferir el primer Polygon / MultiPolygon con coordenadas
    const withGeom = parsed.features.find(
      (f) =>
        f.geometry &&
        (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon') &&
        f.geometry.coordinates
    );
    if (!withGeom?.geometry) throw new Error(mensajes.archivos.poligonoInvalido);
    geometry = withGeom.geometry;
  }

  return asPolygon(geometry);
}

export async function parseKMZFile(file: File): Promise<GeoJSONPolygon> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(file);
  const kmlName = Object.keys(zip.files).find((n) => n.endsWith('.kml'));
  if (!kmlName) throw new Error(mensajes.archivos.kmzSinKml);

  const kml = await zip.files[kmlName].async('string');
  const coordMatch = kml.match(/<coordinates>([\s\S]*?)<\/coordinates>/);
  if (!coordMatch) throw new Error(mensajes.archivos.kmzSinCoordenadas);

  const pairs = coordMatch[1]
    .trim()
    .split(/\s+/)
    .map((s) => s.split(',').map(Number))
    .filter((p) => p.length >= 2);

  const ring = pairs.map(([lng, lat]) => [lng, lat]);
  if (ring.length > 0) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
  }

  return { type: 'Polygon', coordinates: [ring] };
}

export async function leerPoligonoDesdeArchivo(file: File): Promise<GeoJSONPolygon> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.kmz') || name.endsWith('.kml')) {
    if (name.endsWith('.kml')) {
      // KML suelto: reutilizar parser de coordenadas
      const kml = await file.text();
      const coordMatch = kml.match(/<coordinates>([\s\S]*?)<\/coordinates>/);
      if (!coordMatch) throw new Error(mensajes.archivos.kmzSinCoordenadas);
      const pairs = coordMatch[1]
        .trim()
        .split(/\s+/)
        .map((s) => s.split(',').map(Number))
        .filter((p) => p.length >= 2);
      const ring = pairs.map(([lng, lat]) => [lng, lat]);
      if (ring.length > 0) {
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) ring.push(first);
      }
      return { type: 'Polygon', coordinates: [ring] };
    }
    return parseKMZFile(file);
  }
  if (name.endsWith('.geojson') || name.endsWith('.json')) {
    return parseGeoJSONFile(await file.text());
  }
  throw new Error(mensajes.archivos.formatoNoSoportado);
}

export function centroDePoligono(poligono: GeoJSONPolygon): { lat: number; lng: number } {
  const ring = poligono.coordinates[0] ?? [];
  if (ring.length === 0) return { lat: -26.8, lng: -65.2 };
  let sumLat = 0;
  let sumLng = 0;
  const n = ring.length > 1 ? ring.length - 1 : ring.length;
  for (let i = 0; i < n; i++) {
    sumLng += ring[i][0];
    sumLat += ring[i][1];
  }
  return { lat: sumLat / n, lng: sumLng / n };
}

export function geoToLatLng(poligono: GeoJSONPolygon): [number, number][] {
  return poligono.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);
}
