"use client";

import { useEffect, useState } from "react";
import { settingsService } from "@/services/settingsService";
import {
  normalizeBrandLogos,
  resolveDisplayBrandLogos,
  type BrandLogo,
} from "../domain/brandLogo";

export function useCampaignBrandLogos(campaignSlug?: string) {
  const [logos, setLogos] = useState<BrandLogo[]>(() =>
    resolveDisplayBrandLogos([])
  );
  const [loading, setLoading] = useState(Boolean(campaignSlug));

  useEffect(() => {
    if (!campaignSlug) {
      setLogos(resolveDisplayBrandLogos([]));
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    void settingsService
      .getPublic(campaignSlug)
      .then((settings) => {
        if (cancelled) return;
        const configured = normalizeBrandLogos(settings.brandLogos);
        setLogos(resolveDisplayBrandLogos(configured));
      })
      .catch(() => {
        if (!cancelled) {
          setLogos(resolveDisplayBrandLogos([]));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignSlug]);

  return { logos, loading };
}
