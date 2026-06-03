"use client";

import { useCallback, useEffect, useRef } from "react";
import { popupAnalyticsService } from "../application/popupAnalyticsService";
import type { PopupType } from "../domain/popupAnalytics";

export function usePopupAnalytics(campaignSlug: string, popupType: PopupType) {
  const impressionIdRef = useRef<string | null>(null);
  const clickedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    void popupAnalyticsService.recordImpression(campaignSlug, popupType).then((result) => {
      if (!cancelled) {
        impressionIdRef.current = result.impressionId;
      }
    });

    return () => {
      cancelled = true;
      const impressionId = impressionIdRef.current;
      if (impressionId && !clickedRef.current) {
        void popupAnalyticsService.recordDismiss(campaignSlug, impressionId);
      }
    };
  }, [campaignSlug, popupType]);

  const trackClick = useCallback(() => {
    clickedRef.current = true;
    const impressionId = impressionIdRef.current;
    if (impressionId) {
      void popupAnalyticsService.recordClick(campaignSlug, impressionId);
    }
  }, [campaignSlug]);

  return { trackClick };
}
