/**
 * raffleService.ts
 * All raffle operations through the REST API.
 *
 * Note: dates are returned as ISO strings from the API (serialized by
 * serializeDocData on the server). The winners page no longer reads
 * Firestore directly — it uses this service exclusively, which means all
 * auth goes through the server-side Firebase ID token middleware.
 */

import { api } from "@/lib/apiClient";

export interface Raffle {
  id: string;
  name: string;
  winnerCount: number;
  /** ISO 8601 string from the REST API */
  createdAt: string;
}

export interface RaffleWinner {
  id: string;
  raffleId: string;
  raffleName: string;
  originalSubmissionId: string;
  fullName: string;
  prize: string;
  score: number;
  percentage: number;
  giftReceived: boolean;
  /** ISO 8601 string from the REST API */
  selectedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const raffleService = {
  async getAllRaffles(): Promise<Raffle[]> {
    const res = await api.get<ApiResponse<Raffle[]>>("/raffles", true);
    return res.data;
  },

  async getWinners(raffleId: string): Promise<RaffleWinner[]> {
    const res = await api.get<ApiResponse<RaffleWinner[]>>(
      `/raffles/${encodeURIComponent(raffleId)}/winners`,
      true
    );
    return res.data;
  },

  async createRaffle(data: {
    winnerCount: number;
    minScore?: number;
    prizeWinnersOnly?: boolean;
  }): Promise<{ raffle: Raffle; winners: RaffleWinner[] }> {
    const res = await api.post<ApiResponse<{ raffle: Raffle; winners: RaffleWinner[] }>>(
      "/raffles",
      data,
      true
    );
    return res.data;
  },

  async updateGiftStatus(winnerId: string, giftReceived: boolean): Promise<void> {
    await api.patch(
      `/raffles/winners/${encodeURIComponent(winnerId)}`,
      { giftReceived },
      true
    );
  },
};