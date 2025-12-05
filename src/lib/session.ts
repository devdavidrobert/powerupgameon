// src/lib/session.ts
import { generateUUID } from "./utils";

/**
 * Generates or returns a session ID that lives for 12 hours
 */
export const getSessionId = (): string => {
  if (typeof window === "undefined") return "";

  const key = "steam_session_id";
  const expiryKey = "steam_session_expiry";

  const existing = localStorage.getItem(key);
  const expiry = localStorage.getItem(expiryKey);

  const now = Date.now();

  // If session exists and not expired → reuse
  if (existing && expiry && now < parseInt(expiry)) {
    return existing;
  }

  // Otherwise: create new 12-hour session
  const newSession = generateUUID();
  const expiresAt = now + 12 * 60 * 60 * 1000; // +12 hours

  localStorage.setItem(key, newSession);
  localStorage.setItem(expiryKey, expiresAt.toString());

  return newSession;
};

/**
 * Optional: Force reset session (admin use)
 */
export const clearSession = () => {
  localStorage.removeItem("steam_session_id");
  localStorage.removeItem("steam_session_expiry");
};