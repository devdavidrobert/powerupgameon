import { describe, expect, it } from "vitest";
import {
  isKnownRegistrationError,
  registrationErrorMessage,
} from "./registrationErrors";

describe("registrationErrors", () => {
  it("recognizes backend registration error codes", () => {
    expect(isKnownRegistrationError("GEO_IP_MISMATCH")).toBe(true);
    expect(isKnownRegistrationError("NAME_TAKEN")).toBe(true);
    expect(isKnownRegistrationError("RATE_LIMITED")).toBe(true);
    expect(isKnownRegistrationError("UNKNOWN")).toBe(false);
  });

  it("returns backend message for known errors", () => {
    expect(
      registrationErrorMessage("GEO_IP_MISMATCH", "Disable VPN and try again.")
    ).toBe("Disable VPN and try again.");
  });

  it("uses rate-limit copy when code is RATE_LIMITED", () => {
    expect(registrationErrorMessage("RATE_LIMITED")).toContain("Too many registration attempts");
  });
});
