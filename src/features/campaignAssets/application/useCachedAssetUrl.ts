"use client";

import { useEffect, useState } from "react";
import { prefetchAssetUrl, resolveCachedAssetUrl } from "./campaignAssetCache";

export function useCachedAssetUrl(remoteUrl: string | null | undefined): string | undefined {
  const [resolved, setResolved] = useState(() => resolveCachedAssetUrl(remoteUrl));

  useEffect(() => {
    const trimmed = remoteUrl?.trim();
    if (!trimmed) {
      setResolved(undefined);
      return;
    }

    const immediate = resolveCachedAssetUrl(trimmed);
    setResolved(immediate);

    if (immediate !== trimmed) return;

    let cancelled = false;
    void prefetchAssetUrl(trimmed).then((localUrl) => {
      if (!cancelled && localUrl) {
        setResolved(localUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [remoteUrl]);

  return resolved;
}
