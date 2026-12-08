import { GeoJSONPolygon } from '../types';

/** Formato compatible con Firestore (sin arrays anidados). */
export interface PoligonoFirestore {
  type: 'Polygon';
  ring: Array<{ lng: number; lat: number }>;
}

export function poligonoToFirestore(poly: GeoJSONPolygon): PoligonoFirestore {
  return {
    type: 'Polygon',
    ring: poly.coordinates[0].map(([lng, lat]) => ({ lng, lat })),
  };
}

export function poligonoFromFirestore(
  stored: PoligonoFirestore | GeoJSONPolygon | undefined
): GeoJSONPolygon | undefined {
  if (!stored) return undefined;

  if ('ring' in stored && Array.isArray(stored.ring)) {
    const ring = stored.ring.map(({ lng, lat }) => [lng, lat] as [number, number]);
    if (ring.length > 0) {
      const [firstLng, firstLat] = ring[0];
      const [lastLng, lastLat] = ring[ring.length - 1];
      if (firstLng !== lastLng || firstLat !== lastLat) {
        ring.push([firstLng, firstLat]);
      }
    }
    return { type: 'Polygon', coordinates: [ring] };
  }

  if ('coordinates' in stored && Array.isArray(stored.coordinates)) {
    return stored as GeoJSONPolygon;
  }

  return undefined;
}