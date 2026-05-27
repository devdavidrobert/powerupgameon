import { describe, expect, it } from "vitest";
import { normalizePrizeId, normalizePrizeList } from "./normalizePrize";

describe("normalizePrizeId", () => {
  it("prefers explicit id when present", () => {
    expect(
      normalizePrizeId({ id: "p1", name: "Steam Can", order: 1 }, 0).id
    ).toBe("p1");
  });

  it("falls back to firestore metadata when id is missing", () => {
    expect(
      normalizePrizeId(
        {
          _firestore_id: "prize-abc",
          name: "Steam Can",
          order: 1,
        } as never,
        0
      ).id
    ).toBe("prize-abc");
  });

  it("ignores blank id values and uses firestore metadata", () => {
    expect(
      normalizePrizeId(
        {
          id: "   ",
          _firestore_id: "prize-abc",
          name: "Steam Can",
          order: 1,
        } as never,
        0
      ).id
    ).toBe("prize-abc");
  });
});

describe("normalizePrizeList", () => {
  it("normalizes every row", () => {
    const prizes = normalizePrizeList([
      { name: "A", order: 1, _firestore_id: "a" } as never,
      { id: "b", name: "B", order: 2 } as never,
    ]);

    expect(prizes.map((p) => p.id)).toEqual(["a", "b"]);
  });
});
