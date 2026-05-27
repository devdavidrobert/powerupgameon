"use client";

import { useEffect, useState } from "react";
import { getLocalAssetUrl, prefetchAssetUrl } from "./campaignAssetCache";

/** Resolves to a local blob URL only — never a remote URL. */
export function useCachedAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const [localUrl, setLocalUrl] = useState<string | undefined>(() => getLocalAssetUrl(remoteUrl));

  useEffect(() => {
    const trimmed = remoteUrl?.trim();
    if (!trimmed) {
      setLocalUrl(undefined);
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
