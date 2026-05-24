import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";

/** Parse service account JSON from .env (supports quoted values and \\n in private_key). */
export function parseServiceAccountJson(raw: string): Record<string, unknown> {
  let value = raw.trim();
  if (
    (value.startsWith("'") && value.endsWith("'")) ||
    (value.startsWith('"') && value.endsWith('"'))
  ) {
    value = value.slice(1, -1);
  }
  const parsed = JSON.parse(value) as Record<string, unknown>;
  const key = parsed.private_key;
  if (typeof key === "string" && key.includes("\\n")) {
    parsed.private_key = key.replace(/\\n/g, "\n");
  }
  return parsed;
}

function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!json?.trim()) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  }

  const serviceAccount = parseServiceAccountJson(json) as { project_id?: string };
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    serviceAccount.project_id;

  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID is required.");
  }

  return initializeApp({
    credential: cert(serviceAccount as Parameters<typeof cert>[0]),
    projectId,
  });
}

/**
 * Mint a Firebase session cookie from a fresh ID token (use only after admin checks).
 */
/** Verify ID token against the Firebase project tied to FIREBASE_SERVICE_ACCOUNT_JSON (matches session cookie minting). */
export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken> {
  const auth = getAuth(getAdminApp());
  return auth.verifyIdToken(idToken);
}

export async function createSessionFromIdToken(
  idToken: string,
  expiresInMs: number
): Promise<string> {
  const auth = getAuth(getAdminApp());
  return auth.createSessionCookie(idToken, { expiresIn: expiresInMs });
}

export async function verifyAdminSessionCookie(sessionCookie: string): Promise<DecodedIdToken> {
  const auth = getAuth(getAdminApp());
  return auth.verifySessionCookie(sessionCookie, true);
}
