/**
 * submissionService.ts
 * All submission operations through the REST API.
 */

import { api } from "@/lib/apiClient";
import { getSessionId } from "@/lib/session";

interface Submission {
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

interface SpinResult {
  prize: string;
  isRealPrize: boolean;
}

export const submissionService = {
  /**
   * Record a quiz result (failed attempt or initiate a spin with prize="pending").
   */
  async create(data: {
    fullName: string;
    normalizedName: string;
    score: number;
    total: number;
    percentage: number;
    prize?: string;
  }): Promise<Submission> {
    const sessionId = getSessionId();
    if (!sessionId) throw new Error("Session expired. Please restart.");

    const res = await api.post<ApiResponse<Submission>>("/submissions", {
      ...data,
      sessionId,
    });

    return res.data;
  },

  /**
   * Spin the wheel server-side and get the assigned prize back.
   * The backend handles inventory limits and prize selection.
   */
  async spin(sessionId: string): Promise<SpinResult> {
    const res = await api.post<ApiResponse<SpinResult>>(
      `/submissions/${sessionId}/spin`,
      {}
    );
    return res.data;
  },

  /**
   * Legacy updatePrize shim — now a no-op on the client since
   * the spin endpoint handles prize assignment server-side.
   * Kept to avoid breaking existing call sites if any remain.
   */
  async updatePrize(_sessionId: string, _prize: string): Promise<void> {
    // Prize is now assigned by the /spin endpoint — nothing to do here.
  },
};
