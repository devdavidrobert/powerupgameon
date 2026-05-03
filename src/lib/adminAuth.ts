/**
 * Require Firebase custom claim `admin: true` and/or email in ALLOWED_ADMIN_EMAILS.
 * Set ALLOWED_ADMIN_EMAILS in env (comma-separated) for bootstrap; use custom claims in production.
 */
export function assertAdminAccess(payload: { email?: string; admin?: boolean }): void {
  const allowlist = (process.env.ALLOWED_ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  const hasClaim = payload.admin === true; // custom claim from Firebase ID / session token

  if (hasClaim) return;
  if (allowlist.length > 0 && email && allowlist.includes(email)) return;

  const err = new Error("FORBIDDEN_ADMIN");
  (err as Error & { code?: string }).code = "FORBIDDEN_ADMIN";
  throw err;
}
