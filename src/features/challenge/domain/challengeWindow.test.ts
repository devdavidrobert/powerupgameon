import { describe, expect, it } from "vitest";
import {
  parseChallengeStartTimeFromErrorData,
  parseChallengeTime,
  statusFromApiErrorCode,
} from "./challengeWindow";

describe("challengeWindow", () => {
  it("maps API error codes to statuses", () => {
    expect(statusFromApiErrorCode("CHALLENGE_NOT_STARTED")).toBe("not_started");
    expect(statusFromApiErrorCode("CHALLENGE_ENDED")).toBe("ended");
    expect(statusFromApiErrorCode("CAMPAIGN_REQUIRED")).toBe("campaign_required");
    expect(statusFromApiErrorCode("CAMPAIGN_NOT_ACTIVE")).toBe("campaign_not_active");
    expect(statusFromApiErrorCode("OTHER")).toBeNull();
  });

  it("parses challenge time values defensively", () => {
    expect(parseChallengeTime(1_700_000_000_000)?.getTime()).toBe(1_700_000_000_000);
    expect(parseChallengeTime("not-a-date")).toBeNull();
    expect(parseChallengeStartTimeFromErrorData({ challengeStartTime: 1_700_000_000_000 })?.getTime()).toBe(
      1_700_000_000_000
    );
  });
});
