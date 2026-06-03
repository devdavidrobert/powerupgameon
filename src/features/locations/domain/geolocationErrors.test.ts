import { describe, expect, it } from "vitest";
import {
  GEOLOCATION_READ_ATTEMPTS,
  geolocationFailureMessage,
  isGeolocationFailure,
} from "./geolocationErrors";

describe("geolocationErrors", () => {
  it("tries low accuracy before high accuracy", () => {
    expect(GEOLOCATION_READ_ATTEMPTS[0]?.enableHighAccuracy).toBe(false);
    expect(GEOLOCATION_READ_ATTEMPTS[1]?.enableHighAccuracy).toBe(true);
  });

  it("detects geolocation failures", () => {
    expect(isGeolocationFailure(new Error("Geolocation failed"))).toBe(true);
    expect(isGeolocationFailure(new Error("Network error"))).toBe(false);
  });

  it("falls back to a generic message for unknown errors", () => {
    expect(geolocationFailureMessage(null)).toContain("Location access is required");
  });
});
