import { afterEach, describe, expect, it } from "vitest";
import {
  clearChallengeProgress,
  loadChallengeProgress,
  saveChallengeProgress,
  shouldPersistChallengeProgress,
  shouldResumeQuiz,
} from "./challengeProgress";

afterEach(() => {
  sessionStorage.clear();
});

describe("challengeProgress", () => {
  it("saves and restores progress for the same campaign", () => {
    saveChallengeProgress({
      campaignSlug: "summer-game",
      stage: "quiz",
      firstName: "Peter",
      lastName: "Odhi",
      answers: [0, null, 2],
      questionIndex: 1,
      registered: true,
    });

    expect(loadChallengeProgress("summer-game")).toEqual({
      campaignSlug: "summer-game",
      stage: "quiz",
      firstName: "Peter",
      lastName: "Odhi",
      answers: [0, null, 2],
      questionIndex: 1,
      registered: true,
    });
  });

  it("ignores progress from another campaign", () => {
    saveChallengeProgress({
      campaignSlug: "winter-game",
      stage: "quiz",
      registered: true,
    });

    expect(loadChallengeProgress("summer-game")).toBeNull();
  });

  it("detects when the quiz should resume", () => {
    expect(
      shouldResumeQuiz({
        campaignSlug: "summer-game",
        stage: "quiz",
        registered: true,
      })
    ).toBe(true);
    expect(
      shouldResumeQuiz({
        campaignSlug: "summer-game",
        stage: "name",
        registered: false,
      })
    ).toBe(false);
  });

  it("clears saved progress", () => {
    saveChallengeProgress({
      campaignSlug: "summer-game",
      stage: "name",
    });
    clearChallengeProgress();
    expect(loadChallengeProgress("summer-game")).toBeNull();
  });

  it("blocks quiz persistence until answers are hydrated", () => {
    expect(shouldPersistChallengeProgress("name", 0, 0)).toBe(true);
    expect(shouldPersistChallengeProgress("quiz", 0, 0)).toBe(false);
    expect(shouldPersistChallengeProgress("quiz", 3, 0)).toBe(false);
    expect(shouldPersistChallengeProgress("quiz", 3, 3)).toBe(true);
  });
});
