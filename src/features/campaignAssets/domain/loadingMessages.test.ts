import { describe, expect, it } from "vitest";
import {
  initialLoadingMessageIndex,
  LOADING_SPLASH_MESSAGES,
  pickLoadingMessageIndex,
} from "./loadingMessages";

describe("loadingMessages", () => {
  it("returns a valid initial index for each variant", () => {
    for (const variant of ["assets", "challenge", "gate"] as const) {
      const index = initialLoadingMessageIndex(variant);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(LOADING_SPLASH_MESSAGES[variant].length);
    }
  });

  it("picks a different message when more than one exists", () => {
    const next = pickLoadingMessageIndex("assets", 0);
    expect(next).toBeGreaterThanOrEqual(0);
    expect(next).toBeLessThan(LOADING_SPLASH_MESSAGES.assets.length);
    expect(next).not.toBe(0);
  });
});
