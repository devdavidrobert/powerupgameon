import {
  GEOLOCATION_READ_ATTEMPTS,
  type GeolocationReadOptions,
  type PlayerGeolocationCoords,
} from "../domain/geolocationErrors";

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

/** Tries Wi‑Fi/network fix first, then high-accuracy GPS (avoids kCLErrorLocationUnknown on many Macs). */
export async function requestPlayerGeolocation(): Promise<PlayerGeolocationCoords> {
  let lastError: unknown;

  for (const options of GEOLOCATION_READ_ATTEMPTS) {
    try {
      return await readPositionOnce(options);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError ?? new Error("Unable to read device location.");
}

let warmupTask: Promise<PlayerGeolocationCoords | null> | null = null;

/** Best-effort cache warm-up while the player fills the registration form. */
export function warmPlayerGeolocation(): void {
  if (typeof navigator === "undefined" || !navigator.geolocation) return;
  warmupTask ??= requestPlayerGeolocation()
    .then((coords) => coords)
    .catch(() => null)
    .finally(() => {
      warmupTask = null;
    });
}
