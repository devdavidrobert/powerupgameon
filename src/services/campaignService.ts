/**
 * campaignService.ts — admin campaign list and selection.
 */

import { api } from "@/lib/apiClient";

export interface Campaign {
  id: string;
  slug: string;
  name: string;
  status: string;
  challengeStartTime?: number | null;
  challengeEndTime?: number | null;
  staggerMode?: string;
  geoEnforcement?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const campaignService = {
  async list(): Promise<Campaign[]> {
    const res = await api.get<ApiResponse<Campaign[]>>("/campaigns", true);
    return res.data ?? [];
  },

  async get(slug: string): Promise<Campaign> {
    const res = await api.get<ApiResponse<Campaign>>(`/campaigns/${slug}`, true);
    return res.data;
  },
};
