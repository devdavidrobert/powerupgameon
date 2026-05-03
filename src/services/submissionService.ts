/**
 * submissionService.ts
 * All submission operations through the REST API.
 */

import { api } from "@/lib/apiClient";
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
  name: string;
  order: number;
  isRealPrize: boolean;
}

export interface SpinResponseData {
  prize: SpinPrize;
  animationDuration: number;
  idempotent?: boolean;
}

export const submissionService = {
  /**
   * Record quiz answers. Score, percentage, and prize are computed server-side.
   */
  async create(data: {
    fullName: string;
    normalizedName: string;
    answers: number[];
  }): Promise<Submission> {
    const sessionId = getSessionId();
    if (!sessionId) throw new Error("Session expired. Please restart.");

    const res = await api.post<ApiResponse<Submission>>("/submissions", {
      fullName: data.fullName,
      normalizedName: data.normalizedName,
      answers: data.answers,
      sessionId,
    });

    return res.data;
  },

  /**
   * Server-side wheel outcome (inventory limits enforced on the API).
   * Uses short-lived spinToken from a perfect-score submission (not sessionId).
   */
  async spin(spinToken: string): Promise<SpinResponseData> {
    const res = await api.post<ApiResponse<SpinResponseData>>("/spin", {
      spinToken,
    });
    return res.data;
  },

  /**
   * Admin: paginated submissions (repeat with nextCursor until exhausted).
   */
  async listPage(limit: number, cursor?: string | null): Promise<{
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
    }>(`/submissions?${params}`, true);
  },

  async updatePrize(_sessionId: string, _prize: string): Promise<void> {
    /* Legacy no-op — prize is assigned by POST /api/spin */
  },
};
