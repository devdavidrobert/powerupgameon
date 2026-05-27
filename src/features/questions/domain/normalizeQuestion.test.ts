import { describe, expect, it } from "vitest";
import { normalizeQuestion, resolveQuestionType } from "./normalizeQuestion";

describe("normalizeQuestion", () => {
  it("fills true/false options when missing", () => {
    const q = normalizeQuestion({
      text: "Is it true?",
      type: "true_false",
      order: 1,
    });
    expect(q.options).toEqual([{ label: "True" }, { label: "False" }]);
  });

  it("defaults multiple choice options to empty array", () => {
    const q = normalizeQuestion({
      text: "Pick one",
      type: "multiple_choice",
      order: 1,
    });
    expect(q.options).toEqual([]);
  });

  it("infers rating type from rating field", () => {
    expect(
      resolveQuestionType({
        text: "Rate us",
        rating: { min: 1, max: 5 },
        order: 1,
      })
    ).toBe("rating");
  });
});
