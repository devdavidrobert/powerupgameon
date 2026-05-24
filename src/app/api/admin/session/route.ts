import { NextResponse } from "next/server";
import { FirebaseAuthError } from "firebase-admin/auth";
import { assertAdminAccess } from "@/lib/adminAuth";
import { createSessionFromIdToken, verifyFirebaseIdToken } from "@/lib/firebaseAdmin";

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
    const code =
      e instanceof FirebaseAuthError
        ? e.code
        : e && typeof e === "object" && "code" in e
          ? String((e as { code?: string }).code)
          : "";
    const message = e instanceof Error ? e.message : "Unknown error";
    const isDev = process.env.NODE_ENV !== "production";

    if (code === "FORBIDDEN_ADMIN") {
      return NextResponse.json({ success: false, message: "Admin access required." }, { status: 403 });
    }

    // Firebase Admin uses auth/* codes for ID token validation failures.
    if (code.startsWith("auth/")) {
      return NextResponse.json(
        {
          success: false,
          message: isDev ? message : "Invalid or expired sign-in. Try again.",
          errorCode: code,
        },
        { status: 401 }
      );
    }

    let configCode = "INTERNAL_AUTH_SETUP_ERROR";
    if (message.includes("FIREBASE_SERVICE_ACCOUNT_JSON")) {
      configCode = "MISSING_FIREBASE_SERVICE_ACCOUNT_JSON";
    } else if (message.includes("FIREBASE_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID")) {
      configCode = "MISSING_FIREBASE_PROJECT_ID";
    } else if (
      message.includes("JSON") ||
      message.includes("private_key") ||
      message.includes("project_id") ||
      message.includes("client_email")
    ) {
      configCode = "INVALID_FIREBASE_SERVICE_ACCOUNT_JSON";
    }

    console.error("Admin session creation failed:", { code, message });
    return NextResponse.json(
      {
        success: false,
        message: isDev ? message : "Auth server misconfigured.",
        errorCode: code || configCode,
        hint: isDev
          ? "Check FIREBASE_SERVICE_ACCOUNT_JSON in .env and restart `npm run dev`. Admin login uses Next.js (port 3000), not the Rust API (port 4000)."
          : undefined,
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
