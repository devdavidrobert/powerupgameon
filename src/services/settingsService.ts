/**
 * settingsService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath, campaignApiPathFor } from "@/lib/campaign";

export interface GameSettings {
  challengeStartTime: number | string | null;
  challengeEndTime: number | string | null;
  updatedAt: number | string | null;
  staggerMode?: string;
  staggerSchedule?: unknown;
  geoEnforcement?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const settingsService = {
  async getPublic(campaignSlug?: string): Promise<GameSettings> {
    const path = campaignSlug
      ? campaignApiPathFor(campaignSlug, "/settings")
      : campaignApiPath("/settings");
    const res = await api.get<ApiResponse<GameSettings>>(path);
    return res.data;
  },

  async get(): Promise<GameSettings> {
    const res = await api.get<ApiResponse<GameSettings>>(adminCampaignApiPath("/settings"), true);
    return res.data;
  },

  async update(data: {
    challengeStartTime?: number | null;
    challengeEndTime?: number | null;
    staggerMode?: string;
    geoEnforcement?: string;
  }): Promise<GameSettings> {
    const res = await api.put<ApiResponse<GameSettings>>(
      adminCampaignApiPath("/settings"),
      data,
      true
    );
    return res.data;
  },

  async clearTimers(): Promise<void> {
    await api.delete(adminCampaignApiPath("/settings/timers"), true);
  },
};
