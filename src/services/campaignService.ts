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
  staggerSchedule?: { releaseAt: number; releasePercent: number }[] | null;
  geoEnforcement?: string;
  createdAt?: number | null;
  updatedAt?: number | null;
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

  async create(data: {
    slug: string;
    name: string;
    status?: "draft" | "active" | "archived";
  }): Promise<Campaign> {
    const res = await api.post<ApiResponse<Campaign>>("/campaigns", data, true);
    return res.data;
  },

  async update(
    slug: string,
    data: Partial<Pick<Campaign, "name" | "status">>
  ): Promise<Campaign> {
    const res = await api.put<ApiResponse<Campaign>>(`/campaigns/${encodeURIComponent(slug)}`, data, true);
    return res.data;
  },

  async archive(slug: string): Promise<void> {
    await api.delete(`/campaigns/${encodeURIComponent(slug)}`, true);
  },
};
