import { describe, expect, it } from "vitest";
import { formatSubmissionAnswers, formatStoredAnswerLabel } from "./formatSubmissionAnswers";
import type { Question } from "@/types/question";

const mc: Question = {
  text: "Favorite drink?",
  type: "multiple_choice",
  order: 1,
  options: [{ label: "Steam" }, { label: "Water" }, { label: "Juice" }],
};

const multi: Question = {
  text: "Pick flavors",
  type: "multiple_choice",
  allowMultipleSelections: true,
  order: 2,
  options: [{ label: "Citrus" }, { label: "Berry" }, { label: "Mint" }],
};

const tf: Question = {
  text: "Steam is energizing?",
  type: "true_false",
  order: 3,
  options: [{ label: "True" }, { label: "False" }],
};

const inputQ: Question = {
  text: "Any feedback?",
  type: "input",
  order: 4,
  inputRules: { valueMode: "text" },
};

const ratingQ: Question = {
  text: "Rate the event",
  type: "rating",
  order: 5,
  rating: { min: 1, max: 5 },
};

describe("formatSubmissionAnswers", () => {
  it("formats single-choice, multi-select, true/false, input, rating, and skipped", () => {
    const lines = formatSubmissionAnswers(
      [mc, multi, tf, inputQ, ratingQ],
      [0, { selected: [0, 2] }, 1, "Great event", 4]
    );

    expect(lines).toEqual([
      { questionIndex: 0, questionText: "Favorite drink?", answerLabel: "Steam" },
      { questionIndex: 1, questionText: "Pick flavors", answerLabel: "Citrus, Mint" },
      { questionIndex: 2, questionText: "Steam is energizing?", answerLabel: "False" },
      { questionIndex: 3, questionText: "Any feedback?", answerLabel: "Great event" },
      { questionIndex: 4, questionText: "Rate the event", answerLabel: "4" },
    ]);
  });

  it("labels null answers as Skipped", () => {
    expect(formatStoredAnswerLabel(mc, null)).toBe("Skipped");
    const lines = formatSubmissionAnswers([mc], [null]);
    expect(lines[0].answerLabel).toBe("Skipped");
  });

  it("pairs answers by array index, not by re-sorting question order", () => {
    // Presentation order may differ from numeric `order` if the caller passes
    // an unsorted list; answers still belong to the same index as at quiz time.
    const q2 = { ...mc, text: "Second", order: 2 };
    const q1 = { ...tf, text: "First", order: 1 };
    const lines = formatSubmissionAnswers([q2, q1], [0, 1]);
    expect(lines[0].questionText).toBe("Second");
    expect(lines[0].answerLabel).toBe("Steam");
    expect(lines[1].questionText).toBe("First");
    expect(lines[1].answerLabel).toBe("False");
  });

  it("returns empty array when answers missing", () => {
    expect(formatSubmissionAnswers([mc], undefined)).toEqual([]);
    expect(formatSubmissionAnswers([mc], [])).toEqual([]);
  });

  it("accepts multi-select stored as a plain number array", () => {
    expect(formatStoredAnswerLabel(multi, [1, 2])).toBe("Berry, Mint");
  });
});
