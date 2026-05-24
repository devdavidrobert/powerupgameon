import { describe, expect, it } from "vitest";
import { campaignRequiresGeolocation } from "./geofenceRequirement";

describe("campaignRequiresGeolocation", () => {
  it("requires geolocation when campaign has enabled locations", () => {
    expect(campaignRequiresGeolocation(true)).toBe(true);
  });

  it("does not require geolocation when campaign has no locations", () => {
    expect(campaignRequiresGeolocation(false)).toBe(false);
    expect(campaignRequiresGeolocation(undefined)).toBe(false);
  });
});
