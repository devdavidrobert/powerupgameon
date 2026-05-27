/**
 * prizeService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { normalizePrizeList } from "@/features/prizes/domain/normalizePrize";
import { SPIN_TOKEN_KEY } from "@/features/spin/application/useSpinWheel";
import { getSessionId } from "@/lib/session";
import type { Prize } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const prizeService = {
  async getAll(): Promise<Prize[]> {
    const res = await api.get<ApiResponse<Array<Prize & Record<string, unknown>>>>(
      campaignApiPath("/prizes")
    );
    return normalizePrizeList(res.data ?? []);
  },

  /** Prizes the player can actually win at their registered location (real + consolation). */
  async getWheelPrizes(): Promise<Prize[]> {
    const params = new URLSearchParams();
    const sessionId = getSessionId();
    if (sessionId) {
      params.set("sessionId", sessionId);
    } else {
      const spinToken =
        typeof window !== "undefined" ? sessionStorage.getItem(SPIN_TOKEN_KEY) : null;
      if (!spinToken) {
        throw new Error("Session expired. Please restart the challenge.");
      }
      params.set("spinToken", spinToken);
    }
    const res = await api.get<ApiResponse<Prize[]>>(
      `${campaignApiPath("/spin/wheel-prizes")}?${params}`
    );
    return res.data;
  },

  async getAllAdmin(): Promise<Prize[]> {
    const res = await api.get<ApiResponse<Array<Prize & Record<string, unknown>>>>(
      adminCampaignApiPath("/prizes/admin/full"),
      true
    );
    return normalizePrizeList(res.data ?? []);
  },

  async getById(id: string): Promise<Prize> {
    const res = await api.get<ApiResponse<Prize>>(campaignApiPath(`/prizes/${id}`));
    return res.data;
  },

  async create(data: {
    name: string;
    isRealPrize?: boolean;
    order?: number;
    imageUrl?: string | null;
  }): Promise<Prize> {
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

  async reorder(orderedIds: string[]): Promise<void> {
    await Promise.all(
      orderedIds.map((id, index) => this.update(id, { order: index + 1 }))
    );
  },

  subscribe(
    callback: (prizes: Prize[]) => void,
    onError?: (error: unknown) => void
  ): () => void {
    let cancelled = false;

    const sessionId = getSessionId();
    const hasSpinToken =
      typeof window !== "undefined" && Boolean(sessionStorage.getItem(SPIN_TOKEN_KEY));
    if (!sessionId && !hasSpinToken) {
      onError?.(new Error("Session expired. Please restart the challenge."));
      return () => {
        cancelled = true;
      };
    }

    this.getWheelPrizes()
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
