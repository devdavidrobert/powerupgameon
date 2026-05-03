/**
 * questionService.ts
 * All question operations now go through the REST API.
 * The subscribe pattern is replaced with a one-time fetch since we no
 * longer have real-time Firestore listeners on the client for this resource.
 */

import { api } from "@/lib/apiClient";
import type { Question } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const questionService = {
  /**
   * Fetch all questions (ordered by `order`).
   */
  async getAll(): Promise<Question[]> {
    const res = await api.get<ApiResponse<Question[]>>("/questions");
    return res.data;
  },

  /**
   * Fetch a single question by ID.
   */
  async getById(id: string): Promise<Question> {
    const res = await api.get<ApiResponse<Question>>(`/questions/${id}`);
    return res.data;
  },

  /**
   * Create a new question. Requires admin auth.
   */
  async create(data: Omit<Question, "id">): Promise<Question> {
    const res = await api.post<ApiResponse<Question>>("/questions", data, true);
    return res.data;
  },

  /**
   * Update an existing question. Requires admin auth.
   */
  async update(id: string, data: Partial<Question>): Promise<Question> {
    const res = await api.put<ApiResponse<Question>>(`/questions/${id}`, data, true);
    return res.data;
  },

  /**
   * Delete a question. Requires admin auth.
   */
  async delete(id: string): Promise<void> {
    await api.delete(`/questions/${id}`, true);
  },

  /**
   * Legacy subscribe shim — polls the API once and calls callback.
   * Keeps compatibility with useQuestions hook without real-time updates.
   * For real-time, you can poll with setInterval or upgrade to WebSockets later.
   */
  subscribe(callback: (questions: Question[]) => void): () => void {
    let cancelled = false;

    this.getAll()
      .then((questions) => {
        if (!cancelled) callback(questions);
      })
      .catch(console.error);

    return () => { cancelled = true; };
  },
};
