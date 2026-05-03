/**
 * prizeService.ts
 * All prize operations through the REST API.
 */

import { api } from "@/lib/apiClient";
import type { Prize } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const prizeService = {
  async getAll(): Promise<Prize[]> {
    const res = await api.get<ApiResponse<Prize[]>>("/prizes");
    return res.data;
  },

  async getById(id: string): Promise<Prize> {
    const res = await api.get<ApiResponse<Prize>>(`/prizes/${id}`);
    return res.data;
  },

  async create(data: { name: string; isRealPrize?: boolean; order?: number }): Promise<Prize> {
    const res = await api.post<ApiResponse<Prize>>("/prizes", data, true);
    return res.data;
  },

  async update(id: string, data: Partial<Prize>): Promise<Prize> {
    const res = await api.put<ApiResponse<Prize>>(`/prizes/${id}`, data, true);
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/prizes/${id}`, true);
  },

  /**
   * Legacy subscribe shim for backward compatibility with usePrizes hook.
   */
  subscribe(callback: (prizes: Prize[]) => void): () => void {
    let cancelled = false;

    this.getAll()
      .then((prizes) => {
        if (!cancelled) callback(prizes.sort((a, b) => a.order - b.order));
      })
      .catch(console.error);

    return () => { cancelled = true; };
  },
};
