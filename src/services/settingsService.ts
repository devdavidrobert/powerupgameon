/**
 * settingsService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";

export interface GameSettings {
  challengeStartTime: string | null;
  challengeEndTime: string | null;
  updatedAt: string | null;
  staggerMode?: string;
  staggerSchedule?: unknown;
  geoEnforcement?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const settingsService = {
  async get(): Promise<GameSettings> {
    const res = await api.get<ApiResponse<GameSettings>>(campaignApiPath("/settings"));
    return res.data;
  },

  async update(data: {
    challengeStartTime?: string | null;
    challengeEndTime?: string | null;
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
