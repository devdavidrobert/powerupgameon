import type { InventoryRow } from "@/services/inventoryService";
import type { Prize } from "@/types/prize";

export type PrizeInventorySummary = {
  prizeId: string;
  prizeName: string;
  totalQuantity: number;
  awardedCount: number;
  releasableNow: number;
  remaining: number;
  slotCount: number;
};

export type PrizeInventoryCard = {
  prizeId: string;
  prizeName: string;
  awarded: number;
  cap: number;
  remaining: number;
  configured: boolean;
  usesStagger: boolean;
  totalQuantity: number;
  isMaxed: boolean;
};

export function aggregateInventoryByPrizeId(
  rows: InventoryRow[]
): Record<string, PrizeInventorySummary> {
  const out: Record<string, PrizeInventorySummary> = {};
  for (const row of rows) {
    const cur = out[row.prizeId] ?? {
      prizeId: row.prizeId,
      prizeName: row.prizeName,
      totalQuantity: 0,
      awardedCount: 0,
      releasableNow: 0,
      remaining: 0,
      slotCount: 0,
    };
    cur.totalQuantity += row.totalQuantity;
    cur.awardedCount += row.awardedCount;
    cur.releasableNow += row.releasableNow;
    cur.remaining += row.remaining;
    cur.slotCount += 1;
    cur.prizeName = row.prizeName;
    out[row.prizeId] = cur;
  }
  return out;
}

export function buildPrizeInventoryCards(
  realPrizes: Prize[],
  inventoryRows: InventoryRow[],
  winsByPrizeId: Record<string, number>,
  locationId?: string
): PrizeInventoryCard[] {
  const scopedInventory = locationId
    ? inventoryRows.filter((r) => r.locationId === locationId)
    : inventoryRows;

  const inventoryByPrizeId = aggregateInventoryByPrizeId(scopedInventory);

  return realPrizes.map((prize) => {
    const inv = inventoryByPrizeId[prize.id];
    const winsFromSubmissions = winsByPrizeId[prize.id] ?? 0;
    const awarded = Math.max(inv?.awardedCount ?? 0, winsFromSubmissions);
    const configured = (inv?.slotCount ?? 0) > 0;
    const releasable = inv?.releasableNow ?? 0;
    const totalQuantity = inv?.totalQuantity ?? 0;
    const cap = configured ? releasable : 0;
    const remaining = configured ? Math.max(0, releasable - awarded) : 0;
    const usesStagger =
      configured && totalQuantity > 0 && releasable < totalQuantity;
    const isMaxed = configured && cap > 0 && remaining <= 0;

    return {
      prizeId: prize.id,
      prizeName: prize.name,
      awarded,
      cap,
      remaining,
      configured,
      usesStagger,
      totalQuantity,
      isMaxed,
    };
  });
}
