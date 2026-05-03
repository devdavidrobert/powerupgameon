import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Fast gate: no session cookie → login. Full verification runs in admin layout (Node, firebase-admin).
 */
export function middleware(request: NextRequest) {
  if (!request.cookies.get("steam_admin_session")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path+"],
};
