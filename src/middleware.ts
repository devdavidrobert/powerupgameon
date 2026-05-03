import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js edge middleware.
 *
 * Responsibilities:
 *   1. Admin route protection — redirect to /login if the session cookie is absent.
 *   2. Content-Security-Policy — applied to every response to mitigate XSS.
 *
 * CSP NOTES
 * ─────────
 * • `script-src` allows 'self' plus Vercel Analytics.
 *   If you add third-party scripts, explicitly list their origins here rather
 *   than using 'unsafe-inline' or wildcard sources.
 * • `img-src` allows self, data URIs, and the Steam/Kenafric CDN domains used
 *   for logo images.
 * • `connect-src` covers the backend API and Firebase Auth endpoints. Update
 *   NEXT_PUBLIC_API_URL to match your deployed API origin.
 * • Report-only mode: to test without enforcing, change the header name to
 *   Content-Security-Policy-Report-Only and add a report-uri directive.
 */

const ADMIN_COOKIE = "steam_admin_session";

// Derive the API origin from the env var (strip trailing path).
const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL
  ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
  : "http://localhost:4000";

function buildCsp(nonce: string): string {
  const directives: Record<string, string> = {
    "default-src": "'self'",

    // Allow scripts from self, Vercel Analytics, and nonce-gated inline scripts.
    // Next.js inlines a small hydration bootstrap — the nonce covers it.
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      // Vercel Analytics
      "https://va.vercel-scripts.com",
    ].join(" "),

    // Styles: Next.js injects critical CSS as inline <style> tags.
    "style-src": "'self' 'unsafe-inline' https://fonts.googleapis.com",

    "font-src": "'self' https://fonts.gstatic.com",

    "img-src": [
      "'self'",
      "data:",
      "blob:",
      // Steam Energy & Kenafric logo CDN origins
      "https://www.steamenergydrink.com",
      "https://kenafricbev.com",
    ].join(" "),

    "connect-src": [
      "'self'",
      API_ORIGIN,
      // Firebase Auth REST API
      "https://identitytoolkit.googleapis.com",
      "https://securetoken.googleapis.com",
      // Vercel Analytics
      "https://va.vercel-scripts.com",
      "https://vitals.vercel-insights.com",
    ].join(" "),

    "frame-ancestors": "'none'",
    "form-action": "'self'",
    "base-uri": "'self'",
    "object-src": "'none'",
    "upgrade-insecure-requests": "",
  };

  return Object.entries(directives)
    .map(([k, v]) => (v ? `${k} ${v}` : k))
    .join("; ");
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── 1. Admin route guard ────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (!request.cookies.get(ADMIN_COOKIE)?.value) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  // ── 2. Attach CSP to every response ────────────────────────────
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const response = NextResponse.next({
    request: {
      headers: new Headers({
        ...Object.fromEntries(request.headers.entries()),
        // Pass nonce to layout/pages via a custom header so server components
        // can forward it to inline <script nonce="…"> tags if needed.
        "x-nonce": nonce,
      }),
    },
  });

  response.headers.set("Content-Security-Policy", csp);

  // Additional hardening headers.
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     *   - _next/static  (static assets)
     *   - _next/image   (image optimisation)
     *   - favicon.ico
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};