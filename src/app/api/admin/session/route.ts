import { NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebaseToken";

const COOKIE = "steam_admin_session";
const MAX_AGE = 60 * 60 * 12;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { idToken?: string };
    const idToken = body.idToken;
    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ success: false, message: "idToken required." }, { status: 400 });
    }

    await verifyFirebaseIdToken(idToken);

    const res = NextResponse.json({ success: true });
    res.cookies.set(COOKIE, idToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MAX_AGE,
    });
    return res;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid token." }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
