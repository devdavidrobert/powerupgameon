const FIREBASE_STORAGE_HOST = "firebasestorage.googleapis.com";

/** Remote image hosts fetched via the same-origin CDN proxy (browser connect-src). */
const PROXIED_ASSET_HOSTS = new Set([
  FIREBASE_STORAGE_HOST,
  "www.steamenergydrink.com",
  "kenafricbev.com",
]);

export function isImageDataUri(url: string | null | undefined): boolean {
  const trimmed = url?.trim() ?? "";
  if (!trimmed.startsWith("data:")) return false;
  const comma = trimmed.indexOf(",");
  if (comma < 0) return false;
  const meta = trimmed.slice(5, comma).toLowerCase();
  return meta.includes(";base64") && meta.startsWith("image/");
}

/** Same-origin Vercel CDN proxy for remote campaign images. */
export function toCdnAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const trimmed = remoteUrl?.trim();
  if (!trimmed) return undefined;

  if (isImageDataUri(trimmed) || trimmed.startsWith("/cdn/asset?src=")) {
    return trimmed;
  }

  if (!isProxiedAssetUrl(trimmed)) {
    return trimmed;
  }

  return `/cdn/asset?src=${encodeURIComponent(trimmed)}`;
}

export function isFirebaseStorageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === FIREBASE_STORAGE_HOST;
  } catch {
    return false;
  }
}

export function isProxiedAssetUrl(url: string): boolean {
  if (isImageDataUri(url)) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !PROXIED_ASSET_HOSTS.has(parsed.hostname)) return false;
    if (parsed.hostname === FIREBASE_STORAGE_HOST) {
      const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (!bucket || !parsed.pathname.startsWith(`/v0/b/${encodeURIComponent(bucket)}/o/`)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function resolveAssetFetchUrl(remoteUrl: string): string {
  return toCdnAssetUrl(remoteUrl) ?? remoteUrl;
}
