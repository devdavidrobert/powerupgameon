import { NextResponse } from "next/server";
import { assertAdminAccess } from "@/lib/adminAuth";
import { createSessionFromIdToken } from "@/lib/firebaseAdmin";
import { verifyFirebaseIdToken } from "@/lib/firebaseToken";

const COOKIE = "steam_admin_session";
const EXPIRES_MS = 60 * 60 * 12 * 1000;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { idToken?: string };
    const idToken = body.idToken;
    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ success: false, message: "idToken required." }, { status: 400 });
    }

    const payload = await verifyFirebaseIdToken(idToken);
    assertAdminAccess(payload);

    const sessionCookie = await createSessionFromIdToken(idToken, EXPIRES_MS);

    const res = NextResponse.json({ success: true });
    res.cookies.set(COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: EXPIRES_MS / 1000,
    });
    return res;
  } catch (e: unknown) {
    const code = e && typeof e === "object" && "code" in e ? String((e as { code?: string }).code) : "";
    if (code === "FORBIDDEN_ADMIN") {
      return NextResponse.json({ success: false, message: "Admin access required." }, { status: 403 });
    }
    return NextResponse.json({ success: false, message: "Invalid token." }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
