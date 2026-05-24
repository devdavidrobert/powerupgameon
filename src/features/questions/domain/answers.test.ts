import { describe, expect, it } from "vitest";
import { isQuestionAnswered, validateInputAnswer } from "./answers";
import type { Question } from "@/types/question";

describe("isQuestionAnswered", () => {
  it("requires non-empty text for input questions", () => {
    const q: Question = { text: "Name?", type: "input", order: 1 };
    expect(isQuestionAnswered(q, "")).toBe(false);
    expect(isQuestionAnswered(q, "  ")).toBe(false);
    expect(isQuestionAnswered(q, "Steam")).toBe(true);
  });

  it("requires numeric rating", () => {
    const q: Question = {
      text: "Rate",
      type: "rating",
      rating: { min: 1, max: 5 },
      order: 1,
    };
    expect(isQuestionAnswered(q, null)).toBe(false);
    expect(isQuestionAnswered(q, 4)).toBe(true);
  });
});

describe("validateInputAnswer", () => {
  it("enforces mixed mode", () => {
    expect(validateInputAnswer("abc", { valueMode: "mixed" })).toMatch(/letters and numbers/);
    expect(validateInputAnswer("abc1", { valueMode: "mixed" })).toBeNull();
  });
});
