import { describe, expect, it } from "vitest";
import {
  canProceedFromQuestion,
  allRequiredQuestionsAnswered,
  isQuestionAnswered,
  questionAllowsMultipleSelections,
  toggleMultiSelectIndex,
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
  });
});
