import { describe, expect, it } from "vitest";
import {
  DEFAULT_STAGGER_ACTIVE_HOURS,
  normalizeStaggerActiveHours,
  validateStaggerActiveHours,
} from "./staggerActiveHours";

describe("staggerActiveHours", () => {
  it("defaults to disabled daytime window", () => {
    expect(normalizeStaggerActiveHours(null)).toEqual(
      expect.objectContaining({
        enabled: false,
        start: DEFAULT_STAGGER_ACTIVE_HOURS.start,
        end: DEFAULT_STAGGER_ACTIVE_HOURS.end,
      })
    );
  });

  it("requires end after start when enabled", () => {
    const err = validateStaggerActiveHours({
      enabled: true,
      start: "18:00",
      end: "09:00",
      utcOffsetMinutes: 180,
    });
    expect(err).toMatch(/after/i);
  });

  it("accepts valid daytime range", () => {
    const err = validateStaggerActiveHours({
      enabled: true,
      start: "09:00",
      end: "18:00",
      utcOffsetMinutes: 180,
    });
    expect(err).toBeNull();
  });
});
