"use client";

import { useEffect, useState } from "react";
import { isImageDataUri } from "../domain/cdnAssetUrl";
import { getLocalAssetUrl, prefetchAssetUrl } from "./campaignAssetCache";

/** Resolves to a local blob URL or inline data URI — never a remote http(s) URL. */
export function useCachedAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const [localUrl, setLocalUrl] = useState<string | undefined>(() => {
    const trimmed = remoteUrl?.trim();
    if (!trimmed) return undefined;
    if (isImageDataUri(trimmed)) return trimmed;
    return getLocalAssetUrl(trimmed);
  });

  useEffect(() => {
    const trimmed = remoteUrl?.trim();
    if (!trimmed) {
      setLocalUrl(undefined);
      return;
    }

    if (isImageDataUri(trimmed)) {
      setLocalUrl(trimmed);
      return;
    }

    const cached = getLocalAssetUrl(trimmed);
    if (cached) {
      setLocalUrl(cached);
      return;
    }

    let cancelled = false;
    void prefetchAssetUrl(trimmed).then((downloaded) => {
      if (!cancelled) {
        setLocalUrl(downloaded ?? undefined);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [remoteUrl]);

  return localUrl;
}
