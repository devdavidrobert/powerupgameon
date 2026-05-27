import { describe, expect, it } from "vitest";
import {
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

  it("toggles multi-select indices", () => {
    expect(toggleMultiSelectIndex([0], 2)).toEqual([0, 2]);
    expect(toggleMultiSelectIndex([0, 2], 0)).toEqual([2]);
  });
});
