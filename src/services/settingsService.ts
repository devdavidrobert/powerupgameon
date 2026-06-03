/**
 * settingsService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import type { BrandLogo } from "@/features/branding/domain/brandLogo";
import type { PlayerOutcomeCopy } from "@/features/playerOutcome/domain/playerOutcomeCopy";
import { resolveRegistrationFormHeader } from "@/features/registration/domain/registrationForm";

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
  /** Minimum % of gradable questions correct to unlock the wheel (0–100). */
  spinPassPercent?: number;
  staggerMode?: StaggerMode;
  staggerSchedule?: StaggerStep[] | null;
  staggerActiveHoursEnabled?: boolean;
  staggerActiveHoursStart?: string | null;
  staggerActiveHoursEnd?: string | null;
  staggerActiveHoursUtcOffsetMinutes?: number | null;
  geoEnforcement?: GeoEnforcement;
  brandLogos?: BrandLogo[] | null;
  playerOutcomeCopy?: PlayerOutcomeCopy | null;
  registrationFormHeader?: string | null;
  /** True when the campaign has at least one enabled geofence location. */
  hasGeofenceLocations?: boolean;
  /** Cooldown before the same IP can register, submit, or spin again (seconds). */
  ipRateLimitWindowSecs?: number;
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

  async getPublic(
    campaignSlug?: string
  ): Promise<
    Pick<
      GameSettings,
      | "spinPassPercent"
      | "brandLogos"
      | "playerOutcomeCopy"
      | "registrationFormHeader"
      | "hasGeofenceLocations"
    >
  > {
    const res = await api.get<ApiResponse<GameSettings>>(
      campaignApiPath("/settings", campaignSlug)
    );
    return {
      spinPassPercent: res.data?.spinPassPercent ?? 100,
      brandLogos: res.data?.brandLogos ?? [],
      playerOutcomeCopy: res.data?.playerOutcomeCopy ?? {},
      registrationFormHeader: resolveRegistrationFormHeader(res.data?.registrationFormHeader),
      hasGeofenceLocations: res.data?.hasGeofenceLocations ?? false,
    };
  },

  async update(data: {
    challengeStartTime?: number | null;
    challengeEndTime?: number | null;
    spinPassPercent?: number;
    staggerMode?: StaggerMode;
    staggerSchedule?: StaggerStep[] | null;
    staggerActiveHoursEnabled?: boolean;
    staggerActiveHoursStart?: string;
    staggerActiveHoursEnd?: string;
    staggerActiveHoursUtcOffsetMinutes?: number;
    geoEnforcement?: GeoEnforcement;
    brandLogos?: BrandLogo[] | null;
    playerOutcomeCopy?: PlayerOutcomeCopy | null;
    registrationFormHeader?: string;
    ipRateLimitWindowSecs?: number;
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
