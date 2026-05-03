/**
 * settingsService.ts
 * Game schedule settings through the REST API.
 */

import { api } from "@/lib/apiClient";

export interface GameSettings {
  challengeStartTime: string | null;
  challengeEndTime: string | null;
  updatedAt: string | null;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const settingsService = {
  async get(): Promise<GameSettings> {
    const res = await api.get<ApiResponse<GameSettings>>("/settings");
    return res.data;
  },

  async update(data: {
    challengeStartTime?: string | null;
    challengeEndTime?: string | null;
  }): Promise<GameSettings> {
    const res = await api.put<ApiResponse<GameSettings>>("/settings", data, true);
    return res.data;
  },

  async clearTimers(): Promise<void> {
    await api.delete("/settings/timers", true);
  },
};
