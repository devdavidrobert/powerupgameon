import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebaseToken";
import { assertAdminAccess } from "@/lib/adminAuth";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("steam_admin_session")?.value;

  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  try {
    const payload = await verifyFirebaseIdToken(token);
    assertAdminAccess(payload);
    return NextResponse.next();
  } catch {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", request.nextUrl.pathname);
    const res = NextResponse.redirect(url);
    res.cookies.set("steam_admin_session", "", { httpOnly: true, path: "/", maxAge: 0 });
    return res;
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path+"],
};
