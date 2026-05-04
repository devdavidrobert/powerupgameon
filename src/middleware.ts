import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js edge middleware.
 *
 * Admin route protection — redirect to /login if the session cookie is absent.
 *
 * CSP is defined only in `next.config.ts` (`headers()`). A second, stricter CSP
 * here used a per-request nonce without wiring that nonce into every framework
 * inline script, which blocked hydration and Turbopack. To use nonce-based
 * script-src with Next.js, you must follow the official nonce pipeline end-to-end.
 */

const ADMIN_COOKIE = "steam_admin_session";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (!request.cookies.get(ADMIN_COOKIE)?.value) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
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