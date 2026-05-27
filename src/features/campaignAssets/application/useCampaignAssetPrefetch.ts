"use client";

import { useEffect, useState } from "react";
import { prefetchCampaignAssets } from "./prefetchCampaignAssets";

const PREFETCH_TIMEOUT_MS = 20_000;

export function useCampaignAssetPrefetch(campaignSlug: string) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const slug = campaignSlug.trim();
    if (!slug) {
      setReady(true);
      return;
    }

    let cancelled = false;
    setReady(false);

    const timeout = setTimeout(() => {
      if (!cancelled) setReady(true);
    }, PREFETCH_TIMEOUT_MS);

    void prefetchCampaignAssets(slug).finally(() => {
      if (!cancelled) {
        clearTimeout(timeout);
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [campaignSlug]);

  return ready;
}
