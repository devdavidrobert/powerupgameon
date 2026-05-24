import type { PlaceSearchResult } from "@/features/locations/domain/placeSearchResult";

interface ApiResponse {
  success: boolean;
  data: PlaceSearchResult[];
  message?: string;
}

export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const params = new URLSearchParams({ q: trimmed });
  const res = await fetch(`/api/admin/places/search?${params}`, {
    credentials: "include",
  });

  const json = (await res.json().catch(() => ({
    success: false,
    data: [],
    message: "Invalid search response.",
  }))) as ApiResponse;

  if (!res.ok) {
    throw new Error(json.message || "Place search failed.");
  }

  return json.data ?? [];
}
