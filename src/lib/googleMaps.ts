import { GeoJSONPolygon } from '../types';

export function centroPoligono(poligono: GeoJSONPolygon): { lat: number; lng: number } {
  const ring = poligono.coordinates[0];
  const puntos =
    ring.length > 1 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : ring;

  if (puntos.length === 0) return { lat: 0, lng: 0 };

  let sumLat = 0;
  let sumLng = 0;
  for (const [lng, lat] of puntos) {
    sumLng += lng;
    sumLat += lat;
  }

  return { lat: sumLat / puntos.length, lng: sumLng / puntos.length };
}

export function googleMapsUrl(lat: number, lng: number, label?: string): string {
  const query = label ? `${label}@${lat},${lng}` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function googleMapsUrlDesdePoligono(
  poligono: GeoJSONPolygon,
  label?: string
): string {
  const { lat, lng } = centroPoligono(poligono);
  return googleMapsUrl(lat, lng, label);
}