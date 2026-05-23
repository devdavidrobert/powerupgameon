/**
 * raffleService.ts
 */

import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

export interface Raffle {
  id: string;
  name: string;
  winnerCount: number;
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
  selectedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const raffleService = {
  async getAllRaffles(): Promise<Raffle[]> {
    const res = await api.get<ApiResponse<Raffle[]>>(adminCampaignApiPath("/raffles"), true);
    return res.data;
  },

  async getWinners(raffleId: string): Promise<RaffleWinner[]> {
    const res = await api.get<ApiResponse<RaffleWinner[]>>(
      adminCampaignApiPath(`/raffles/${encodeURIComponent(raffleId)}/winners`),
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
      adminCampaignApiPath("/raffles"),
      data,
      true
    );
    return res.data;
  },

  async updateGiftStatus(winnerId: string, giftReceived: boolean): Promise<void> {
    await api.patch(
      adminCampaignApiPath(`/raffles/winners/${encodeURIComponent(winnerId)}`),
      { giftReceived },
      true
    );
  },
};
