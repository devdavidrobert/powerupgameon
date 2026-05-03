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
   */
  async spin(sessionId: string): Promise<SpinResponseData> {
    const res = await api.post<ApiResponse<SpinResponseData>>("/spin", {
      sessionId,
    });
    return res.data;
  },

  async updatePrize(_sessionId: string, _prize: string): Promise<void> {
    /* Legacy no-op — prize is assigned by POST /api/spin */
  },
};
