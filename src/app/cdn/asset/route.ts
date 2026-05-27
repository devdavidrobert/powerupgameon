import { isFirebaseStorageUrl } from "@/features/campaignAssets/domain/cdnAssetUrl";

export const runtime = "edge";

const CACHE_CONTROL = "public, s-maxage=31536000, stale-while-revalidate=86400, immutable";

export async function GET(request: Request): Promise<Response> {
  const src = new URL(request.url).searchParams.get("src")?.trim();
  if (!src || !isFirebaseStorageUrl(src)) {
    return new Response("Invalid asset source.", { status: 400 });
  }

  const upstream = await fetch(src, { next: { revalidate: 31536000 } });
  if (!upstream.ok) {
    return new Response("Asset not found.", { status: upstream.status });
  }

  const headers = new Headers();
  headers.set("Cache-Control", CACHE_CONTROL);
  headers.set("Content-Type", upstream.headers.get("Content-Type") ?? "application/octet-stream");

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}
