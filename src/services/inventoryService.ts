import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

/** Matches API `CAMPAIGN_WIDE_LOCATION_ID` — inventory not tied to a geo location. */
export const CAMPAIGN_WIDE_LOCATION_ID = "__campaign__";

export interface InventoryRow {
  locationId: string;
  locationName: string;
  prizeId: string;
  prizeName: string;
  totalQuantity: number;
  awardedCount: number;
  releasableNow: number;
  remaining: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const inventoryService = {
  async list(): Promise<InventoryRow[]> {
    const res = await api.get<ApiResponse<InventoryRow[]>>(
      adminCampaignApiPath("/inventory"),
      true
    );
    return res.data;
  },

  async upsert(data: {
    locationId?: string;
    prizeId: string;
    totalQuantity: number;
  }): Promise<InventoryRow> {
    const res = await api.put<ApiResponse<InventoryRow>>(
      adminCampaignApiPath("/inventory"),
      data,
      true
    );
    return res.data;
  },

  async remove(data: {
    locationId?: string;
    prizeId: string;
  }): Promise<void> {
    await api.delete(adminCampaignApiPath("/inventory"), data, true);
  },
};
