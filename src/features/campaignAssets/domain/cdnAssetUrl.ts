const FIREBASE_STORAGE_HOST = "firebasestorage.googleapis.com";

/** Same-origin Vercel CDN proxy for uploaded campaign assets. */
export function toCdnAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const trimmed = remoteUrl?.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("/cdn/asset?src=")) {
    return trimmed;
  }

  if (!isFirebaseStorageUrl(trimmed)) {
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

export function resolveAssetFetchUrl(remoteUrl: string): string {
  return toCdnAssetUrl(remoteUrl) ?? remoteUrl;
}
