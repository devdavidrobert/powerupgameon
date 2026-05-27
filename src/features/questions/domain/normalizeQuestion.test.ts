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

  it("preserves rating endpoint labels from API", () => {
    const q = normalizeQuestion({
      text: "Rate us",
      type: "rating",
      rating: { min: 1, max: 10, minLabel: "Poor", maxLabel: "Excellent" },
      order: 1,
    });
    expect(q.rating).toEqual({
      min: 1,
      max: 10,
      minLabel: "Poor",
      maxLabel: "Excellent",
    });
  });
});
