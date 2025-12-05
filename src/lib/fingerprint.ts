// src/lib/fingerprint.ts
export const generateFingerprint = (): string => {
    if (typeof window === "undefined") return "";
  
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let canvasData = "no-canvas";
  
    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px Arial";
      ctx.fillText("steam-fingerprint-v3", 2, 2);
      canvasData = canvas.toDataURL();
    } else {
      // Still unique even when canvas is blocked
      canvasData = `no-canvas_${crypto.randomUUID()}`;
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
  
    let fp = localStorage.getItem("steam_fingerprint");
    if (!fp) {
      fp = generateFingerprint();
      localStorage.setItem("steam_fingerprint", fp);
    }
    return fp;
  };