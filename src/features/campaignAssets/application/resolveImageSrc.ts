import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { parseAssetId } from "../domain/assetRef";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export type ResolveImageOptions = { admin?: boolean; campaignSlug?: string };

const resolvedCache = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();

function cacheKey(src: string, options?: ResolveImageOptions): string {
  const admin = options?.admin ? "1" : "0";
  const slug = options?.campaignSlug?.trim() || "";
  return `${src}|admin=${admin}|slug=${slug}`;
}

/**
 * Resolve an `asset://` ref (or pass through data/http URLs) to a displayable src.
 * Uses the public campaign image-assets endpoint.
 */
export async function resolveImageSrc(
  src: string | null | undefined,
  options?: ResolveImageOptions
): Promise<string | null> {
  const trimmed = src?.trim();
  if (!trimmed) return null;

  const assetId = parseAssetId(trimmed);
  if (!assetId) {
    return trimmed;
  }

  const key = cacheKey(trimmed, options);
  const cached = resolvedCache.get(key);
  if (cached) return cached;

  const pending = inflight.get(key);
  if (pending) return pending;

  const task = (async () => {
    try {
      const path = options?.admin
        ? adminCampaignApiPath(`/image-assets/${encodeURIComponent(assetId)}`)
        : campaignApiPath(`/image-assets/${encodeURIComponent(assetId)}`, options?.campaignSlug);
      const res = await api.get<ApiResponse<{ url: string }>>(path, Boolean(options?.admin));
      const url = res.data?.url?.trim();
      if (!url) return null;
      resolvedCache.set(key, url);
      return url;
    } catch {
      return null;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}

export function clearResolvedImageCache(): void {
  resolvedCache.clear();
  inflight.clear();
}
