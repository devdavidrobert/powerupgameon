/**
 * prizeService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import type { Prize } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const prizeService = {
  async getAll(): Promise<Prize[]> {
    const res = await api.get<ApiResponse<Prize[]>>(campaignApiPath("/prizes"));
    return res.data;
  },

  async getAllAdmin(): Promise<Prize[]> {
    const res = await api.get<ApiResponse<Prize[]>>(adminCampaignApiPath("/prizes/admin/full"), true);
    return res.data;
  },

  async getById(id: string): Promise<Prize> {
    const res = await api.get<ApiResponse<Prize>>(campaignApiPath(`/prizes/${id}`));
    return res.data;
  },

  async create(data: { name: string; isRealPrize?: boolean; order?: number }): Promise<Prize> {
    const res = await api.post<ApiResponse<Prize>>(adminCampaignApiPath("/prizes"), data, true);
    return res.data;
  },

  async update(id: string, data: Partial<Prize>): Promise<Prize> {
    const res = await api.put<ApiResponse<Prize>>(
      adminCampaignApiPath(`/prizes/${id}`),
      data,
      true
    );
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(adminCampaignApiPath(`/prizes/${id}`), true);
  },

  subscribe(
    callback: (prizes: Prize[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let cancelled = false;

    this.getAll()
      .then((prizes) => {
        if (!cancelled) callback(prizes.sort((a, b) => a.order - b.order));
      })
      .catch((err) => {
        if (!cancelled) onError?.(err);
      });

    return () => {
      cancelled = true;
    };
  },
};
