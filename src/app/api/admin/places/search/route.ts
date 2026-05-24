import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { assertAdminAccess } from "@/lib/adminAuth";
import { verifyAdminSessionCookie } from "@/lib/firebaseAdmin";
import type { PlaceSearchResult } from "@/features/locations/domain/placeSearchResult";

const ADMIN_COOKIE = "steam_admin_session";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "PowerUpGameOn/1.0 (admin location picker)";

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

async function requireAdminSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!session) {
    return NextResponse.json({ success: false, message: "Not authenticated." }, { status: 401 });
  }

  try {
    const decoded = await verifyAdminSessionCookie(session);
    assertAdminAccess(decoded);
    return null;
  } catch {
    return NextResponse.json({ success: false, message: "Not authenticated." }, { status: 401 });
  }
}

export async function GET(request: Request) {
  const authError = await requireAdminSession();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) {
    return NextResponse.json({ success: true, data: [] });
  }

  const params = new URLSearchParams({
    q: query,
    format: "json",
    limit: "8",
    addressdetails: "0",
  });

  const nominatimRes = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    next: { revalidate: 0 },
  });

  if (!nominatimRes.ok) {
    return NextResponse.json(
      { success: false, message: "Place search provider unavailable." },
      { status: 502 }
    );
  }

  const raw = (await nominatimRes.json()) as NominatimResult[];
  const data: PlaceSearchResult[] = raw
    .map((item) => ({
      id: String(item.place_id),
      label: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }))
    .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

  return NextResponse.json({ success: true, data });
}
