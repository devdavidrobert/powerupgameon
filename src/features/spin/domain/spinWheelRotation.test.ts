import { describe, expect, it } from "vitest";
import type { SpinPrize } from "@/services/submissionService";
import type { Prize } from "@/types/prize";
import { EXTRA_LANDING_LOOPS } from "../domain/spinAnimation";
import { SpinSegmentMismatchError } from "../domain/spinErrors";
import {
  computeLandingRotation,
  resolveSegmentIndex,
  validatePrizeIds,
} from "../domain/spinWheelRotation";

const prizes: Prize[] = [
  { id: "p1", name: "Steam Can", order: 1, isRealPrize: true },
  { id: "p2", name: "So Close", order: 2, isRealPrize: false },
  { id: "p3", name: "Merch", order: 3, isRealPrize: true },
];

describe("resolveSegmentIndex", () => {
  it("finds segment by prize id", () => {
    const spinPrize: SpinPrize = {
      id: "p2",
      name: "So Close",
      order: 2,
      isRealPrize: false,
    };
    expect(resolveSegmentIndex(prizes, spinPrize)).toBe(1);
  });

  it("throws when id is not on wheel", () => {
    const spinPrize: SpinPrize = {
      id: "missing",
      name: "Ghost",
      order: 99,
      isRealPrize: false,
    };
    expect(() => resolveSegmentIndex(prizes, spinPrize)).toThrow(SpinSegmentMismatchError);
  });
});

describe("validatePrizeIds", () => {
  it("throws when a prize is missing id", () => {
    expect(() => validatePrizeIds([{ id: "", name: "X", order: 1 }])).toThrow(
      SpinSegmentMismatchError
    );
  });
});

describe("computeLandingRotation", () => {
  it("includes minimum extra loops from current angle", () => {
    const final = computeLandingRotation(120, 0, 3, EXTRA_LANDING_LOOPS);
    expect(final - 120).toBeGreaterThanOrEqual(EXTRA_LANDING_LOOPS * 360);
  });

  it("targets segment center under top pointer", () => {
    const segmentCount = 3;
    const segmentIndex = 1;
    const current = 0;
    const final = computeLandingRotation(current, segmentIndex, segmentCount, 0);
    const segmentAngle = 360 / segmentCount;
    const winningAngle = segmentIndex * segmentAngle + segmentAngle / 2;
    const normalized = ((final % 360) + 360) % 360;
    const expected = (360 - winningAngle) % 360;
    expect(Math.abs(normalized - expected)).toBeLessThan(0.001);
  });

  it("works from arbitrary holding-spin angle", () => {
    const final = computeLandingRotation(847, 2, 3, EXTRA_LANDING_LOOPS);
    expect(final).toBeGreaterThan(847);
  });
});
