import { resolveAssetFetchUrl } from "../domain/cdnAssetUrl";

const blobUrls = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();

/** Returns a local blob URL only when the asset has been downloaded. */
export function getLocalAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const trimmed = remoteUrl?.trim();
  if (!trimmed) return undefined;
  return blobUrls.get(trimmed);
}

export function isAssetCached(remoteUrl: string): boolean {
  return blobUrls.has(remoteUrl.trim());
}

export async function prefetchAssetUrl(remoteUrl: string): Promise<string | null> {
  const url = remoteUrl.trim();
  if (!url) return null;

  const cached = blobUrls.get(url);
  if (cached) return cached;

  const pending = inflight.get(url);
  if (pending) return pending;

  const task = (async () => {
    try {
      const fetchUrl = resolveAssetFetchUrl(url);
      const response = await fetch(fetchUrl);
      if (!response.ok) return null;

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      blobUrls.set(url, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      inflight.delete(url);
    }
  })();

  inflight.set(url, task);
  return task;
}

export async function prefetchAssetUrls(urls: readonly string[]): Promise<void> {
  const unique = [...new Set(urls.map((url) => url.trim()).filter(Boolean))];
  await Promise.all(unique.map((url) => prefetchAssetUrl(url)));
}

export function clearCampaignAssetCache(): void {
  for (const objectUrl of blobUrls.values()) {
    URL.revokeObjectURL(objectUrl);
  }
  blobUrls.clear();
  inflight.clear();
}
