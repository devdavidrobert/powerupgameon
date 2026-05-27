import { afterEach, describe, expect, it } from "vitest";
import {
  hasCompletedChallenge,
  hasPendingSpin,
  markChallengeCompleted,
  shouldBlockChallengeReplay,
} from "./challengeCompletion";

afterEach(() => {
  sessionStorage.clear();
});

describe("shouldBlockChallengeReplay", () => {
  it("returns false when the quiz is not completed", () => {
    expect(shouldBlockChallengeReplay()).toBe(false);
  });

  it("returns false when completed but a spin token is still pending", () => {
    markChallengeCompleted();
    sessionStorage.setItem("steam_spin_token", "token-123");

    expect(hasCompletedChallenge()).toBe(true);
    expect(hasPendingSpin()).toBe(true);
    expect(shouldBlockChallengeReplay()).toBe(false);
  });

  it("returns true when completed and no spin is pending", () => {
    markChallengeCompleted();

    expect(shouldBlockChallengeReplay()).toBe(true);
  });
});
