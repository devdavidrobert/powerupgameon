export type PlayerGeolocationCoords = { lat: number; lng: number };

/** Order matters: network/Wi‑Fi fix first (works on laptops); GPS second. */
export const GEOLOCATION_READ_ATTEMPTS = [
  { enableHighAccuracy: false, timeout: 20_000, maximumAge: 300_000 },
  { enableHighAccuracy: true, timeout: 30_000, maximumAge: 120_000 },
] as const;

export type GeolocationReadOptions = (typeof GEOLOCATION_READ_ATTEMPTS)[number];

export function geolocationFailureMessage(error: unknown): string {
  if (typeof GeolocationPositionError !== "undefined" && error instanceof GeolocationPositionError) {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return "Location permission is required. Allow location for this site in your browser settings, then try again.";
      case error.POSITION_UNAVAILABLE:
        return "We could not determine your position. On a laptop, turn on Wi‑Fi (it helps location), move closer to a window, or try your phone's browser. Then tap Start Challenge again.";
      case error.TIMEOUT:
        return "Finding your location took too long. Check that location services are on for your browser, wait a few seconds, and try again.";
      default:
        break;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "Location access is required to participate in this campaign. Please enable location and try again.";
}

export function isGeolocationFailure(error: unknown): boolean {
  if (typeof GeolocationPositionError !== "undefined" && error instanceof GeolocationPositionError) {
    return true;
  }
  return error instanceof Error && /geolocation/i.test(error.message);
}
