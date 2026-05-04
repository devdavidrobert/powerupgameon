/**
 * questionService.ts
 * All public question operations go through the REST API (correctIndex never exposed).
 */

import { api } from "@/lib/apiClient";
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
  async getAll(): Promise<Question[]> {
    const res = await api.get<ApiResponse<Array<Question & { correctIndex?: number }>>>(
      "/questions"
    );
    return res.data.map(stripCorrectIndex);
  },

  async getById(id: string): Promise<Question> {
    const res = await api.get<ApiResponse<Question & { correctIndex?: number }>>(
      `/questions/${id}`
    );
    return stripCorrectIndex(res.data);
  },

  async getAllAdminFull(): Promise<AdminQuestion[]> {
    const res = await api.get<ApiResponse<AdminQuestion[]>>("/questions/admin/full", true);
    return res.data;
  },

  async create(data: {
    text: string;
    options: string[];
    correctIndex: number;
    order?: number;
  }): Promise<AdminQuestion> {
    const res = await api.post<ApiResponse<AdminQuestion>>("/questions", data, true);
    return res.data;
  },

  async update(id: string, data: Partial<AdminQuestion>): Promise<AdminQuestion> {
    const res = await api.put<ApiResponse<AdminQuestion>>(`/questions/${id}`, data, true);
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/questions/${id}`, true);
  },

  subscribe(callback: (questions: Question[]) => void): () => void {
    let cancelled = false;

    api
      .get<ApiResponse<Array<Question & { correctIndex?: number }>>>("/questions")
      .then((res) => {
        if (!cancelled) callback(res.data.map(stripCorrectIndex));
      })
      .catch(() => {
        // Must still notify subscribers or useQuestions keeps loading forever.
        if (!cancelled) callback([]);
      });

    return () => {
      cancelled = true;
    };
  },
};
