import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

export interface Location {
  id: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  enabled: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const locationService = {
  async list(): Promise<Location[]> {
    const res = await api.get<ApiResponse<Location[]>>(adminCampaignApiPath("/locations"), true);
    return res.data;
  },

  async create(data: Omit<Location, "id">): Promise<Location> {
    const res = await api.post<ApiResponse<Location>>(
      adminCampaignApiPath("/locations"),
      data,
      true
    );
    return res.data;
  },

  async update(id: string, data: Omit<Location, "id">): Promise<Location> {
    const res = await api.put<ApiResponse<Location>>(
      adminCampaignApiPath(`/locations/${id}`),
      data,
      true
    );
    return res.data;
  },

  async delete(id: string): Promise<{ unassignedPrizes: number; promotedToGlobal: boolean }> {
    const res = await api.delete<ApiResponse<{ unassignedPrizes: number; promotedToGlobal?: boolean }>>(
      adminCampaignApiPath(`/locations/${id}`),
      true
    );
    const payload = res.data ?? {};
    return {
      unassignedPrizes: Number(payload.unassignedPrizes ?? 0),
      promotedToGlobal: Boolean(payload.promotedToGlobal),
    };
  },
};
