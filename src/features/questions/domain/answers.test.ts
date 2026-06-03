import { describe, expect, it } from "vitest";
import {
  canProceedFromQuestion,
  allRequiredQuestionsAnswered,
  isQuestionAnswered,
  questionAllowsMultipleSelections,
  toggleMultiSelectIndex,
  toggleRatingValue,
  toggleSingleSelectIndex,
} from "./answers";
import type { Question } from "@/types/question";

describe("answers", () => {
  it("detects multi-select questions", () => {
    const q = {
      text: "Pick all",
      order: 1,
      type: "multiple_choice" as const,
      allowMultipleSelections: true,
    };
    expect(questionAllowsMultipleSelections(q)).toBe(true);
  });

  it("requires at least one selection for multi-select", () => {
    const q: Question = {
      text: "Pick all",
      order: 1,
      type: "multiple_choice",
      allowMultipleSelections: true,
    };
    expect(isQuestionAnswered(q, [])).toBe(false);
    expect(isQuestionAnswered(q, [0, 2])).toBe(true);
  });

  it("allows optional questions to proceed without an answer", () => {
    const q: Question = {
      text: "Optional note",
      order: 1,
      type: "input",
      optional: true,
    };
    expect(canProceedFromQuestion(q, null)).toBe(true);
    expect(isQuestionAnswered(q, null)).toBe(false);
  });

  it("requires non-optional questions to be answered", () => {
    const q: Question = {
      text: "Required note",
      order: 1,
      type: "input",
    };
    expect(canProceedFromQuestion(q, null)).toBe(false);
  });

  it("validates all required questions before submit", () => {
    const questions: Question[] = [
      { text: "Required", order: 1, type: "input" },
      { text: "Optional", order: 2, type: "input", optional: true },
    ];
    expect(allRequiredQuestionsAnswered(questions, ["hello", null])).toBe(true);
    expect(allRequiredQuestionsAnswered(questions, [null, null])).toBe(false);
  });

  it("toggles multi-select indices", () => {
    expect(toggleMultiSelectIndex([0], 2)).toEqual([0, 2]);
    expect(toggleMultiSelectIndex([0, 2], 0)).toEqual([2]);
    expect(toggleMultiSelectIndex([0], 0)).toBeNull();
  });

  it("toggles single-select choice on and off", () => {
    expect(toggleSingleSelectIndex(null, 1)).toBe(1);
    expect(toggleSingleSelectIndex(1, 1)).toBeNull();
    expect(toggleSingleSelectIndex(1, 2)).toBe(2);
  });

  it("toggles rating selection on and off", () => {
    expect(toggleRatingValue(null, 4)).toBe(4);
    expect(toggleRatingValue(4, 4)).toBeNull();
    expect(toggleRatingValue(4, 5)).toBe(5);
  });
});
