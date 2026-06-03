import {
  GEOLOCATION_READ_ATTEMPTS,
  type GeolocationReadOptions,
  type PlayerGeolocationCoords,
} from "../domain/geolocationErrors";

type CachedPosition = {
  coords: PlayerGeolocationCoords;
  timestamp: number;
};

let lastGoodPosition: CachedPosition | null = null;
let inflightRequest: Promise<PlayerGeolocationCoords> | null = null;
let lastFailureAt: number | null = null;
let lastFailureError: unknown = null;

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes - reuse recent fix to avoid repeated CoreLocation calls
const FAILURE_COOLDOWN_MS = 15_000; // after a failure, don't immediately re-probe the browser (reduces repeated kCLError spam); allow retry after cooldown

function readPositionOnce(options: GeolocationReadOptions): Promise<PlayerGeolocationCoords> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) => reject(err),
      options
    );
  });
}

/**
 * Acquires player geolocation.
 *
 * Mitigations for repeated "CoreLocationProvider: ... kCLErrorLocationUnknown" console spam (common on macOS Safari
 * even when other apps report location, often due to Wi-Fi based positioning or transient CoreLocation state):
 * - Success cache: after a good fix, subsequent calls within TTL return cached value with zero additional getCurrentPosition calls.
 * - In-flight deduping: warmPlayerGeolocation() + the registration call share the exact same promise/attempts.
 * - Short failure cooldown: if the previous attempt failed recently, fail fast with the prior error instead of
 *   re-triggering CoreLocation (prevents a warm failure from causing a second pair of attempts on submit).
 */
export async function requestPlayerGeolocation(): Promise<PlayerGeolocationCoords> {
  const now = Date.now();

  if (lastGoodPosition && now - lastGoodPosition.timestamp < CACHE_TTL_MS) {
    return lastGoodPosition.coords;
  }

  if (inflightRequest) {
    return inflightRequest;
  }

  if (lastFailureAt && now - lastFailureAt < FAILURE_COOLDOWN_MS && lastFailureError != null) {
    // Fail fast without hitting the browser geolocation again (and thus without new CoreLocation logs).
    // Re-throw the original error so callers surface the appropriate geo failure message.
    throw lastFailureError;
  }

  inflightRequest = (async () => {
    let lastError: unknown;

    for (const options of GEOLOCATION_READ_ATTEMPTS) {
      try {
        const coords = await readPositionOnce(options);
        lastGoodPosition = { coords, timestamp: Date.now() };
        lastFailureAt = null;
        lastFailureError = null;
        return coords;
      } catch (error) {
        lastError = error;
      }
    }

    lastFailureAt = Date.now();
    lastFailureError = lastError;
    throw lastError ?? new Error("Unable to read device location.");
  })().finally(() => {
    inflightRequest = null;
  });

  return inflightRequest;
}

/** Best-effort cache warm-up while the player fills the registration form. */
export function warmPlayerGeolocation(): void {
  if (typeof navigator === "undefined" || !navigator.geolocation) return;
  // Will be deduped by inflight if in progress; may hit success cache; swallows for fire-and-forget warm.
  void requestPlayerGeolocation().catch(() => null);
}

/** @internal test helper to isolate cached/inflight state between tests */
export function _resetGeolocationStateForTests(): void {
  lastGoodPosition = null;
  inflightRequest = null;
  lastFailureAt = null;
  lastFailureError = null;
}
