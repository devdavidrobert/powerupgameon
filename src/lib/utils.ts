// src/lib/utils.ts
export const generateSessionToken = () => {
  if (typeof window === "undefined") return null;
  let token = localStorage.getItem("steam_session_token");
  if (!token) {
    token = generateUUID();
    localStorage.setItem("steam_session_token", token);
  }
  return token;
};

export const formatDate = (timestamp: any) => {
  if (!timestamp || !timestamp.toDate) return "—";
  return timestamp.toDate().toLocaleString();
};

// Polyfill for crypto.randomUUID (fallback for older browsers)
export const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback UUID v4 using Math.random
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};