import { describe, expect, it } from "vitest";
import type { InventoryRow } from "@/services/inventoryService";
import type { Prize } from "@/types/prize";
import { buildPrizeInventoryCards } from "./prizeInventoryCards";

const prize = (id: string, name: string): Prize => ({
  id,
  name,
  order: 0,
  isRealPrize: true,
});

const inventoryRow = (
  overrides: Partial<InventoryRow> & Pick<InventoryRow, "prizeId">
): InventoryRow => ({
  locationId: "loc-1",
  locationName: "Main",
  prizeName: "T-Shirt",
  totalQuantity: 100,
  awardedCount: 0,
  releasableNow: 0,
  remaining: 0,
  ...overrides,
});

describe("buildPrizeInventoryCards", () => {
  it("uses releasableNow as cap when stagger has not released any inventory yet", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          prizeId: "p1",
          totalQuantity: 100,
          releasableNow: 0,
          remaining: 0,
        }),
      ],
      {}
    );

    expect(cards[0]).toMatchObject({
      awarded: 0,
      cap: 0,
      remaining: 0,
      usesStagger: true,
      totalQuantity: 100,
      isMaxed: false,
    });
  });

  it("reflects linear stagger mid-campaign", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          prizeId: "p1",
          totalQuantity: 100,
          awardedCount: 10,
          releasableNow: 50,
          remaining: 40,
        }),
      ],
      { p1: 10 }
    );

    expect(cards[0]).toMatchObject({
      awarded: 10,
      cap: 50,
      remaining: 40,
      usesStagger: true,
      totalQuantity: 100,
      isMaxed: false,
    });
  });

  it("shows no stagger footnote when full inventory is releasable", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          prizeId: "p1",
          totalQuantity: 100,
          awardedCount: 30,
          releasableNow: 100,
          remaining: 70,
        }),
      ],
      { p1: 30 }
    );

    expect(cards[0]).toMatchObject({
      cap: 100,
      remaining: 70,
      usesStagger: false,
    });
  });

  it("treats zero releasable outside active hours as zero cap, not full total", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          prizeId: "p1",
          totalQuantity: 50,
          awardedCount: 5,
          releasableNow: 0,
          remaining: 0,
        }),
      ],
      { p1: 5 }
    );

    expect(cards[0]).toMatchObject({
      awarded: 5,
      cap: 0,
      remaining: 0,
      usesStagger: true,
    });
  });

  it("reconciles awarded count from submissions when inventory lags", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          prizeId: "p1",
          totalQuantity: 20,
          awardedCount: 3,
          releasableNow: 10,
          remaining: 7,
        }),
      ],
      { p1: 8 }
    );

    expect(cards[0]).toMatchObject({
      awarded: 8,
      cap: 10,
      remaining: 2,
    });
  });

  it("sums releasable caps across location slots for the same prize", () => {
    const cards = buildPrizeInventoryCards(
      [prize("p1", "T-Shirt")],
      [
        inventoryRow({
          locationId: "loc-1",
          prizeId: "p1",
          totalQuantity: 50,
          releasableNow: 25,
          remaining: 25,
        }),
        inventoryRow({
          locationId: "loc-2",
          prizeId: "p1",
          totalQuantity: 50,
          releasableNow: 25,
          remaining: 25,
        }),
      ],
      {}
    );

    expect(cards[0]).toMatchObject({
      cap: 50,
      totalQuantity: 100,
      remaining: 50,
      usesStagger: true,
    });
  });
});
