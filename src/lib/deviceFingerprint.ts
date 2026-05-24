import { generateUUID } from "./utils";

/**
 * Device fingerprinting for "one entry per person" enforcement.
 *
 * Design notes (per project history):
 * - Lightweight only: no canvas, audio, WebGL, fonts, or WebRTC.
 *   Heavy fingerprinting caused performance/privacy issues in the prior deployment.
 * - Primary signal = stable UUID persisted in localStorage ("steam_device_id").
 *   This survives tab closes and 12h session expiry but resets on "Clear site data" / incognito / new browser profile.
 * - Secondary signals (screen, timezone, hardwareConcurrency, etc.) are coarse
 *   and used only for correlation / admin forensics and optional future IP+signal rules.
 *
 * Privacy: The collected data is sent only at registration time and is used
 * exclusively to enforce fairness for the campaign. See the on-screen notice.
 */

const DEVICE_ID_KEY = "steam_device_id";

export interface LightDeviceFingerprint {
  deviceId: string;
  platform?: string;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  screenWidth?: number;
  screenHeight?: number;
  colorDepth?: number;
  timezone?: string;
  languages?: string;
  fingerprintHash?: string;
}

function simpleHash(input: string): string {
  // Non-crypto FNV-1a 32-bit truncated to 8 hex chars for correlation use.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function getStableDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = generateUUID();
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    // localStorage may be unavailable (private mode, quota, etc.)
    return generateUUID();
  }
}

export function getDeviceFingerprint(): LightDeviceFingerprint {
  const deviceId = getStableDeviceId();

  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { deviceId };
  }

  const nav = navigator as any;
  const scr = window.screen || ({} as Screen);

  const platform = navigator.platform || undefined;
  const hardwareConcurrency = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : undefined;
  const deviceMemory = typeof nav.deviceMemory === "number" ? nav.deviceMemory : undefined;

  const screenWidth = typeof scr.width === "number" ? scr.width : undefined;
  const screenHeight = typeof scr.height === "number" ? scr.height : undefined;
  const colorDepth = typeof scr.colorDepth === "number" ? scr.colorDepth : undefined;

  let timezone: string | undefined;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* ignore */
  }

  const languages = Array.isArray(nav.languages) && nav.languages.length
    ? nav.languages.join(",")
    : (nav.language || undefined);

  // Build a compact signal string for the correlation hash (exclude the stable deviceId itself).
  const signalParts = [
    platform || "",
    hardwareConcurrency ?? "",
    deviceMemory ?? "",
    screenWidth ?? "",
    screenHeight ?? "",
    colorDepth ?? "",
    timezone || "",
    languages || "",
  ].join("|");

  const fingerprintHash = simpleHash(signalParts);

  return {
    deviceId,
    platform,
    hardwareConcurrency,
    deviceMemory,
    screenWidth,
    screenHeight,
    colorDepth,
    timezone,
    languages,
    fingerprintHash,
  };
}

// Convenience async wrapper in case callers prefer await (e.g. future geolocation-style).
export async function getDeviceFingerprintAsync(): Promise<LightDeviceFingerprint> {
  return getDeviceFingerprint();
}
