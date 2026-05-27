import { describe, expect, it } from "vitest";
import {
  DEFAULT_IP_RATE_LIMIT_WINDOW_SECS,
  ipRateLimitMinutesFromSecs,
  ipRateLimitSecsFromMinutes,
  validateIpRateLimitMinutes,
} from "./ipRateLimit";

describe("ipRateLimit", () => {
  it("defaults to 60 minutes when unset", () => {
    expect(ipRateLimitMinutesFromSecs(null)).toBe(60);
    expect(ipRateLimitMinutesFromSecs(undefined)).toBe(60);
  });

  it("converts minutes to seconds for save", () => {
    expect(ipRateLimitSecsFromMinutes(30)).toBe(1800);
  });

  it("validates allowed ranges", () => {
    expect(validateIpRateLimitMinutes(60)).toBeNull();
    expect(validateIpRateLimitMinutes(0)).not.toBeNull();
    expect(validateIpRateLimitMinutes(60 * 24 * 8)).not.toBeNull();
  });

  it("uses one hour default constant", () => {
    expect(DEFAULT_IP_RATE_LIMIT_WINDOW_SECS).toBe(3600);
  });
});
