import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLAYER_OUTCOME_COPY,
  normalizePlayerOutcomeCopy,
  playerOutcomeCopyForSave,
  resolveExitButtonLabel,
  resolvePlayerOutcomeCopy,
} from "./playerOutcomeCopy";

describe("playerOutcomeCopy", () => {
  it("uses defaults when copy is missing", () => {
    expect(resolvePlayerOutcomeCopy(null)).toEqual(DEFAULT_PLAYER_OUTCOME_COPY);
  });

  it("merges configured fields with defaults", () => {
    expect(
      resolvePlayerOutcomeCopy({
        winTitle: "You won!",
        belowThresholdMessage: "Better luck next time.",
      })
    ).toMatchObject({
      winTitle: "You won!",
      winMessage: DEFAULT_PLAYER_OUTCOME_COPY.winMessage,
      belowThresholdMessage: "Better luck next time.",
    });
  });

  it("normalizes blank strings away", () => {
    expect(normalizePlayerOutcomeCopy({ winTitle: "  " })).toEqual({});
  });

  it("strips empty fields before save", () => {
    expect(
      playerOutcomeCopyForSave({
        winTitle: "Winner",
        exitButtonLabel: "   ",
      })
    ).toEqual({ winTitle: "Winner" });
  });

  it("uses visit site label when url is configured without label", () => {
    const copy = resolvePlayerOutcomeCopy({ exitButtonUrl: "https://example.com" });
    expect(resolveExitButtonLabel(copy, "Close")).toBe("Visit Site");
  });

  it("uses fallback label when no url is configured", () => {
    const copy = resolvePlayerOutcomeCopy({});
    expect(resolveExitButtonLabel(copy, "Back to Home")).toBe("Back to Home");
  });
});
