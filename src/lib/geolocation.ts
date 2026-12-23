import { GhatSector } from '../types';

export interface LiveGeoPosition {
  lat: number;
  lng: number;
  accuracyMeters: number;
  timestamp: number;
  source: 'browser_gps';
}

export interface VerifiedGhatLocation {
  lat: number;
  lng: number;
  placeId?: string;
  formattedAddress?: string;
  googleMapsUri?: string;
  cachedAt: number;
}

const VERIFIED_GHAT_CACHE_KEY = 'pushkar_verified_ghat_coords_v1';
// Google Maps Platform ToS permits caching lat/lng for up to 30 consecutive days; use 14 days safely.
const CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export function formatLatLongDisplay(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

export function haversineDistanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function estimateWalkingMinutes(distanceMeters: number): number {
  // Average pilgrim walking speed ~4.2 km/h (70 m/min)
  return Math.max(1, Math.round(distanceMeters / 70));
}

export function requestCurrentGpsPosition(
  options: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 5000,
  }
): Promise<LiveGeoPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Device GPS geolocation is not supported in this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy || 25),
          timestamp: pos.timestamp || Date.now(),
          source: 'browser_gps',
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location access was denied. Enable GPS permission in your browser settings or search a starting point.'
            )
          );
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('GPS fix timed out. Move to an open area or search your starting landmark.'));
        } else {
          reject(new Error('Unable to acquire accurate GPS signal right now.'));
        }
      },
      options
    );
  });
}

export function loadVerifiedGhatLocations(): Record<string, VerifiedGhatLocation> {
  try {
    const raw = localStorage.getItem(VERIFIED_GHAT_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VerifiedGhatLocation>;
    const now = Date.now();
    const valid: Record<string, VerifiedGhatLocation> = {};
    Object.entries(parsed).forEach(([id, entry]) => {
      if (
        entry &&
        typeof entry.lat === 'number' &&
        typeof entry.lng === 'number' &&
        typeof entry.cachedAt === 'number' &&
        now - entry.cachedAt < CACHE_TTL_MS
      ) {
        valid[id] = entry;
      }
    });
    return valid;
  } catch {
    return {};
  }
}

export function saveVerifiedGhatLocation(ghatId: string, loc: VerifiedGhatLocation): void {
  try {
    const current = loadVerifiedGhatLocations();
    current[ghatId] = loc;
    localStorage.setItem(VERIFIED_GHAT_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function resolveGhatCoordinates(
  ghat: GhatSector,
  verifiedMap: Record<string, VerifiedGhatLocation>
): { lat: number; lng: number } | null {
  const verified = verifiedMap[ghat.id];
  if (verified) return { lat: verified.lat, lng: verified.lng };
  if (ghat.geoCoordinates) return ghat.geoCoordinates;
  return null;
}
