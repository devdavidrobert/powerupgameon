/**
 * questionService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath, campaignApiPathFor } from "@/lib/campaign";
import type { AdminQuestion, Question } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

function stripCorrectIndex(q: Question & { correctIndex?: number }): Question {
  const { correctIndex: _removed, ...rest } = q;
  return rest as Question;
}

export const questionService = {
  async getAll(campaignSlug?: string): Promise<Question[]> {
    const path = campaignSlug
      ? campaignApiPathFor(campaignSlug, "/questions")
      : campaignApiPath("/questions");
    const res = await api.get<ApiResponse<Array<Question & { correctIndex?: number }>>>(path);
    return res.data.map(stripCorrectIndex);
  },

  async getById(id: string): Promise<Question> {
    const res = await api.get<ApiResponse<Question & { correctIndex?: number }>>(
      campaignApiPath(`/questions/${id}`)
    );
    return stripCorrectIndex(res.data);
  },

  async getAllAdminFull(): Promise<AdminQuestion[]> {
    const res = await api.get<ApiResponse<AdminQuestion[]>>(
      adminCampaignApiPath("/questions/admin/full"),
      true
    );
    return res.data;
  },

  async create(data: {
    text: string;
    options: string[];
    correctIndex: number;
    order?: number;
  }): Promise<AdminQuestion> {
    const res = await api.post<ApiResponse<AdminQuestion>>(
      adminCampaignApiPath("/questions"),
      data,
      true
    );
    return res.data;
  },

  async update(id: string, data: Partial<AdminQuestion>): Promise<AdminQuestion> {
    const res = await api.put<ApiResponse<AdminQuestion>>(
      adminCampaignApiPath(`/questions/${id}`),
      data,
      true
    );
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(adminCampaignApiPath(`/questions/${id}`), true);
  },
};
