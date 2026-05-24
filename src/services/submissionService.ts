/**
 * submissionService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { getSessionId } from "@/lib/session";

export interface Submission {
  id: string;
  fullName: string;
  score: number;
  total: number;
  percentage: number;
  prize: string;
  status: string;
  spinToken?: string;
  submittedAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface SpinPrize {
  id: string;
  name: string;
  order: number;
  isRealPrize: boolean;
}

export interface SpinResponseData {
  campaignSlug: string;
  prize: SpinPrize;
  idempotent?: boolean;
}

export const submissionService = {
  async create(data: { answers: number[] }): Promise<Submission> {
    const sessionId = getSessionId();
    if (!sessionId) throw new Error("Session expired. Please restart.");

    const res = await api.post<ApiResponse<Submission>>(campaignApiPath("/submissions"), {
      answers: data.answers,
      sessionId,
    });

    return res.data;
  },

  async spin(spinToken: string): Promise<SpinResponseData> {
    const res = await api.post<ApiResponse<SpinResponseData>>(campaignApiPath("/spin"), {
      spinToken,
    });
    return res.data;
  },

  async listPage(
    limit: number,
    cursor?: string | null
  ): Promise<{
    data: Submission[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set("cursor", cursor);
    return api.get<{
      success: boolean;
      data: Submission[];
      nextCursor: string | null;
      hasMore: boolean;
    }>(`${adminCampaignApiPath("/submissions")}?${params}`, true);
  },

  async delete(id: string): Promise<void> {
    await api.delete(adminCampaignApiPath(`/submissions/${encodeURIComponent(id)}`), true);
  },

  async updatePrize(_sessionId: string, _prize: string): Promise<void> {
    /* Legacy no-op — prize is assigned by POST /api/spin */
  },
};
