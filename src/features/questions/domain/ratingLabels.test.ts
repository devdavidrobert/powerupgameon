import { describe, expect, it } from "vitest";
import { ratingEndpointLabel, ratingConfigWithLabels } from "./ratingLabels";

describe("ratingEndpointLabel", () => {
  it("uses configured label when present", () => {
    expect(ratingEndpointLabel("Poor", 1)).toBe("Poor");
    expect(ratingEndpointLabel("Excellent", 10)).toBe("Excellent");
  });

  it("falls back to scale bound when label is missing or blank", () => {
    expect(ratingEndpointLabel(undefined, 1)).toBe("1");
    expect(ratingEndpointLabel("  ", 5)).toBe("5");
  });
});

describe("ratingConfigWithLabels", () => {
  it("trims labels from API payload", () => {
    expect(
      ratingConfigWithLabels({
        min: 1,
        max: 5,
        minLabel: "  Low  ",
        maxLabel: "High",
      })
    ).toEqual({
      min: 1,
      max: 5,
      minLabel: "Low",
      maxLabel: "High",
    });
  });
});
