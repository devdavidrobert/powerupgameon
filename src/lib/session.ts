// src/lib/session.ts
import { generateUUID } from "./utils";
import { clearChallengeProgress } from "@/features/challenge/domain/challengeProgress";

/**
 * Session ID management.
 *
 * SECURITY NOTES
 * ──────────────
 * 1. We use sessionStorage instead of localStorage so the ID is tab-scoped and
 *    cannot be read by scripts running in other tabs or windows.
 *
 * 2. The session ID is still readable by same-origin JavaScript on the page.
 *    A Content-Security-Policy that disallows inline scripts and untrusted
 *    third-party scripts is the primary defence against XSS theft. Ensure CSP
 *    headers are set at the server/CDN layer.
 *
 * 3. Session IDs expire after 12 hours. A new ID is generated on expiry so a
 *    leaked ID becomes invalid after that window.
 *
 * 4. The server-side Registration model enforces the "one play per session"
 *    constraint transactionally, so generating a new ID client-side after expiry
 *    only allows another attempt if the server window also allows it.
 */

const SESSION_KEY = "steam_session_id";
const EXPIRY_KEY = "steam_session_expiry";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

/**
 * Returns a session ID valid for the current tab session.
 * Creates a new one (with a 12-hour TTL) if none exists or if the existing
 * one has expired.
 *
 * Returns an empty string when called outside a browser context.
 */
export const getSessionId = (): string => {
  if (typeof window === "undefined") return "";

  const existing = sessionStorage.getItem(SESSION_KEY);
  const expiry = sessionStorage.getItem(EXPIRY_KEY);
  const now = Date.now();

  if (existing && expiry && now < parseInt(expiry, 10)) {
    return existing;
  }

  // Create a new session.
  const newSession = generateUUID();
  const expiresAt = now + SESSION_TTL_MS;

  sessionStorage.setItem(SESSION_KEY, newSession);
  sessionStorage.setItem(EXPIRY_KEY, String(expiresAt));

  return newSession;
};

/**
 * Explicitly clear the session from storage.
 * Call after the spin flow completes (or when the player did not qualify to spin).
 */
export const clearSession = (): void => {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(EXPIRY_KEY);
  clearChallengeProgress();
};