import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { getDeviceFingerprint } from "@/lib/deviceFingerprint";
import { getSessionId } from "@/lib/session";
import type {
  PopupAnalyticsSummary,
  PopupImpressionResponse,
  PopupType,
} from "../domain/popupAnalytics";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const popupAnalyticsService = {
  async recordImpression(
    campaignSlug: string,
    popupType: PopupType
  ): Promise<PopupImpressionResponse> {
    const res = await api.post<ApiResponse<Record<string, unknown>>>(
      campaignApiPath("/popup-analytics/impressions", campaignSlug),
      {
        popupType,
        sessionId: getSessionId() ?? undefined,
        deviceId: getDeviceFingerprint().deviceId || undefined,
      }
    );

    const data = res.data;
    const impressionId =
      (typeof data.impressionId === "string" && data.impressionId) ||
      (typeof data.id === "string" && data.id) ||
      "";

    return {
      impressionId,
      popupType,
      displayedAt:
        typeof data.displayedAt === "number" ? data.displayedAt : undefined,
    };
  },

  async recordClick(campaignSlug: string, impressionId: string): Promise<void> {
    if (!impressionId) return;
    await api.post(
      campaignApiPath(
        `/popup-analytics/impressions/${encodeURIComponent(impressionId)}/click`,
        campaignSlug
      ),
      {}
    );
  },

  async recordDismiss(campaignSlug: string, impressionId: string): Promise<void> {
    if (!impressionId) return;
    await api.post(
      campaignApiPath(
        `/popup-analytics/impressions/${encodeURIComponent(impressionId)}/dismiss`,
        campaignSlug
      ),
      {}
    );
  },

  async getSummary(): Promise<PopupAnalyticsSummary> {
    const res = await api.get<ApiResponse<PopupAnalyticsSummary>>(
      adminCampaignApiPath("/popup-analytics/summary"),
      true
    );
    return res.data;
  },
};
