// src/lib/fingerprint.ts
import { generateUUID } from './utils'; // Import the polyfill

export const generateFingerprint = (): string => {
  if (typeof window === "undefined") return "";

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let canvasData = "no-canvas";

  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillText("steam-fingerprint-v4", 2, 2);
    canvasData = canvas.toDataURL();
  } else {
    canvasData = `no-canvas_${generateUUID()}`; // Use polyfill
  }

  const data = [
    navigator.userAgent,
    navigator.language,
    screen.width + "x" + screen.height,
    screen.colorDepth,
    screen.pixelDepth,
    new Date().getTimezoneOffset(),
    canvasData,
  ].join("|");

  return btoa(data).slice(0, 128);
};

export const getPersistedFingerprint = (): string => {
  if (typeof window === "undefined") return "";

  // If a previous registration attempt failed, discard the old fingerprint
  if (localStorage.getItem("steam_reg_failed") === "true") {
    localStorage.removeItem("steam_fingerprint");
    localStorage.removeItem("steam_reg_failed");
  }

  let fp = localStorage.getItem("steam_fingerprint");
  if (!fp) {
    fp = generateFingerprint();
    // Do NOT save yet — only save after successful registration
  }
  return fp;
};

export const confirmFingerprintPersisted = (fingerprint: string) => {
  localStorage.setItem("steam_fingerprint", fingerprint);
  localStorage.removeItem("steam_reg_failed"); // Clear failure flag
};