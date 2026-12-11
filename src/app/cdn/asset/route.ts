import { isProxiedAssetUrl } from "@/features/campaignAssets/domain/cdnAssetUrl";

export const runtime = "edge";

const CACHE_CONTROL = "public, s-maxage=31536000, stale-while-revalidate=86400, immutable";

export async function GET(request: Request): Promise<Response> {
  const src = new URL(request.url).searchParams.get("src")?.trim();
  if (!src || !isProxiedAssetUrl(src)) {
    return new Response("Invalid asset source.", { status: 400 });
  }

  const upstream = await fetch(src, { redirect: "manual", next: { revalidate: 31536000 } });
  if (!upstream.ok) {
    return new Response("Asset not found.", { status: upstream.status });
  }

  const contentType = upstream.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (!contentType || !["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(contentType)) {
    return new Response("Unsupported asset type.", { status: 415 });
  }

  const headers = new Headers();
  headers.set("Cache-Control", CACHE_CONTROL);
  headers.set("Content-Type", contentType);
  headers.set("Content-Security-Policy", "sandbox; default-src 'none';");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}
