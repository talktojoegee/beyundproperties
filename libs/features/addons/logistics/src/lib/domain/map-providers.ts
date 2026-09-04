/**
 * Provider-agnostic map / geocoding / routing contracts for Logistics Phase 5.
 * Concrete OSM implementations ship first; Google/Mapbox can plug in later.
 */

export type GeoPoint = { lat: number; lng: number };

export type MapMarkerKind =
  | 'pickup'
  | 'delivery'
  | 'hub'
  | 'shipment'
  | 'rider'
  | 'current';

export interface MapMarkerDto {
  id: string;
  kind: MapMarkerKind;
  label: string;
  lat: number;
  lng: number;
  meta?: Record<string, string | number | null>;
}

export interface GeocodingResult {
  lat: number;
  lng: number;
  displayName: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

export interface MapProviderInterface {
  readonly id: string;
  readonly label: string;
}

export interface GeocodingProviderInterface {
  readonly id: string;
  geocode(query: string, countryHint?: string): Promise<GeocodingResult[]>;
}

export interface RoutingProviderInterface {
  readonly id: string;
  distanceKm(from: GeoPoint, to: GeoPoint): Promise<number>;
}

/** Great-circle distance in kilometers (WGS84). */
export function haversineDistanceKm(from: GeoPoint, to: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export class HaversineRoutingProvider implements RoutingProviderInterface {
  readonly id = 'haversine';
  async distanceKm(from: GeoPoint, to: GeoPoint): Promise<number> {
    return Math.round(haversineDistanceKm(from, to) * 100) / 100;
  }
}
