/**
 * questionService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath, campaignApiPath } from "@/lib/campaign";
import { normalizeQuestionList } from "@/features/questions/domain/normalizeQuestion";
import type { AdminQuestion, Question } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

const ADMIN_FIELDS = ["correctIndex", "correctIndices", "correctAnswer", "correctRating"] as const;

function normalizeQuestionId(
  q: AdminQuestion & Record<string, unknown>,
  index: number
): AdminQuestion {
  const id =
    q.id ??
    (typeof q._firestore_id === "string" ? q._firestore_id : undefined) ??
    (typeof q.__name__ === "string"
      ? q.__name__.split("/").pop()
      : undefined);
  return id ? { ...q, id } : { ...q, id: `question-${q.order ?? index}` };
}

function stripAdminFields(q: Question & Record<string, unknown>): Question {
  const rest = { ...q };
  for (const key of ADMIN_FIELDS) {
    delete rest[key];
  }
  return rest as Question;
}

export const questionService = {
  async getAll(campaignSlug?: string): Promise<Question[]> {
    const path = campaignApiPath("/questions", campaignSlug);
    const res = await api.get<ApiResponse<Array<Question & Record<string, unknown>>>>(path);
    return normalizeQuestionList(
      (res.data ?? []).map((q) => stripAdminFields(q) as Question)
    );
  },

  async getById(id: string): Promise<Question> {
    const res = await api.get<ApiResponse<Question & Record<string, unknown>>>(
      campaignApiPath(`/questions/${id}`)
    );
    return stripAdminFields(res.data);
  },

  async getAllAdminFull(): Promise<AdminQuestion[]> {
    const res = await api.get<ApiResponse<AdminQuestion[]>>(
      adminCampaignApiPath("/questions/admin/full"),
      true
    );
    return normalizeQuestionList(
      (res.data ?? []).map((q, i) =>
        normalizeQuestionId(q as AdminQuestion & Record<string, unknown>, i)
      )
    );
  },

  async create(data: Partial<AdminQuestion> & Pick<AdminQuestion, "text">): Promise<AdminQuestion> {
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

  async reorder(orderedIds: string[]): Promise<void> {
    await Promise.all(
      orderedIds.map((id, index) => this.update(id, { order: index + 1 }))
    );
  },
};
