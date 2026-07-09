/**
 * submissionService.ts
 */

import { api, normalizePaginated } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { getSessionId } from "@/lib/session";

export interface Submission {
  id: string;
  fullName: string;
  score: number;
  total: number;
  percentage: number;
  spinPassPercent?: number;
  questionCount?: number;
  prize: string;
  prizeId?: string;
  isRealPrize?: boolean;
  status: string;
  spinToken?: string;
  submittedAt?: string;
  geoStatus?: string;
  locationId?: string | null;
  locationName?: string;
  sessionId?: string;
  prizeGiven?: boolean;
  /** Full quiz answers as stored in Firestore (admin list/detail). */
  answers?: unknown[];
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
  async create(data: {
    answers: Array<number | string | number[] | null>;
  }): Promise<Submission> {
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
    const res = await api.get<Record<string, unknown>>(
      `${adminCampaignApiPath("/submissions")}?${params}`,
      true
    );
    return normalizePaginated<Submission[]>(res);
  },

  async delete(id: string): Promise<void> {
    await api.delete(adminCampaignApiPath(`/submissions/${encodeURIComponent(id)}`), true);
  },

  async updatePrizeGiven(submissionId: string, prizeGiven: boolean): Promise<void> {
    await api.patch(
      adminCampaignApiPath(`/submissions/${encodeURIComponent(submissionId)}`),
      { prizeGiven },
      true
    );
  },
};
