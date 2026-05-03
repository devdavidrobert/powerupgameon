// src/lib/fingerprint.ts
// Deprecated for registration flows — prefer server-side session IDs. Kept only for legacy/debug; avoid for privacy-sensitive products.
import { generateUUID } from './utils';

/**
 * Generates a highly unique browser/device fingerprint
 */
const generateBaseFingerprint = (): string => {
  if (typeof window === "undefined") return "server-side";

  // Canvas fingerprint
  let canvasData = "no-canvas";
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px 'Arial'";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f60";
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = "#069";
      ctx.fillText("Steam Fingerprint v5", 2, 15);
      ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
      ctx.fillText("Steam Fingerprint v5", 4, 17);
      canvasData = canvas.toDataURL();
    }
  } catch (e) {
    canvasData = `canvas-error_${generateUUID()}`;
  }

  // WebGL fingerprint
  let webglData = "no-webgl";
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") as WebGLRenderingContext | null
      || canvas.getContext("experimental-webgl") as WebGLRenderingContext | null;
    if (gl) {
      const debugInfo = (gl as WebGLRenderingContext).getExtension?.("WEBGL_debug_renderer_info");
      if (debugInfo) {
        webglData = [
          gl.getParameter((debugInfo as any).UNMASKED_VENDOR_WEBGL),
          gl.getParameter((debugInfo as any).UNMASKED_RENDERER_WEBGL)
        ].join("|");
      }
    }
  } catch (e) { /* ignore */ }

  const data = [
    navigator.userAgent,
    navigator.languages?.join(",") || navigator.language,
    screen.width + "x" + screen.height,
    screen.colorDepth,
    screen.pixelDepth,
    navigator.hardwareConcurrency ?? "unknown",
    // @ts-ignore: deviceMemory is not in the TypeScript Navigator definition
    (navigator as any).deviceMemory ?? "unknown",
    "ontouchstart" in window ? "touch" : "no-touch",
    new Date().getTimezoneOffset(),
    canvasData,
    webglData,
  ].join("|||");

  return btoa(unescape(encodeURIComponent(data))); // Proper UTF-8 safe base64
};

/**
 * Fetches user's public IP
 */
const fetchIP = async (): Promise<string> => {
  try {
    const res = await fetch("https://api.ipify.org?format=json", { cache: "no-store" });
    const json = await res.json();
    return json.ip || "unknown";
  } catch {
    return "unknown";
  }
};

/**
 * MAIN: Returns the final unique ID used as Firestore document ID
 * Format: base64_fingerprint___IP___<ip_address>
 */
export const generateFinalId = async (): Promise<string> => {
  const [fingerprint, ip] = await Promise.all([
    Promise.resolve(generateBaseFingerprint()),
    fetchIP(),
  ]);

  return `${fingerprint}___IP___${ip}`;
};

/**
 * Get persisted final ID (or generate new one)
 */
export const getPersistedFinalId = async (): Promise<string> => {
  if (typeof window === "undefined") return "";

  // Clear failed attempts
  if (localStorage.getItem("steam_reg_failed") === "true") {
    localStorage.removeItem("steam_final_id");
    localStorage.removeItem("steam_reg_failed");
  }

  let id = localStorage.getItem("steam_final_id");
  if (!id) {
    id = await generateFinalId();
  }
  return id;
};

/**
 * Persist the final ID after successful registration
 */
export const confirmPersistedFinalId = (id: string) => {
  localStorage.setItem("steam_final_id", id);
  localStorage.removeItem("steam_reg_failed");
};

/**
 * Optional: Get just the base fingerprint for debugging
 */
export const getBaseFingerprint = generateBaseFingerprint;