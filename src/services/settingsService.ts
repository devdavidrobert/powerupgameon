/**
 * settingsService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

export type StaggerMode = "linear" | "stepped" | "immediate";
export type GeoEnforcement = "reject" | "flag";

export interface StaggerStep {
  releaseAt: number;
  releasePercent: number;
}

export interface GameSettings {
  challengeStartTime: number | string | null;
  challengeEndTime: number | string | null;
  updatedAt: number | string | null;
  staggerMode?: StaggerMode;
  staggerSchedule?: StaggerStep[] | null;
  geoEnforcement?: GeoEnforcement;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const settingsService = {
  async get(): Promise<GameSettings> {
    const res = await api.get<ApiResponse<GameSettings>>(adminCampaignApiPath("/settings/admin/full"), true);
    return res.data;
  },

  async update(data: {
    challengeStartTime?: number | null;
    challengeEndTime?: number | null;
    staggerMode?: StaggerMode;
    staggerSchedule?: StaggerStep[] | null;
    geoEnforcement?: GeoEnforcement;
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
