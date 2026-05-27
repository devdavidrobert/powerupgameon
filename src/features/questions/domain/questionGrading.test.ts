import { describe, expect, it } from "vitest";
import { choiceQuestionIsGradable, questionAcceptsAnyAnswer } from "./questionGrading";
import type { AdminQuestion } from "@/types/question";

describe("questionGrading", () => {
  it("detects questionnaire multiple choice", () => {
    const q = { text: "Source?", order: 1, acceptAnyAnswer: true } as AdminQuestion;
    expect(questionAcceptsAnyAnswer(q)).toBe(true);
    expect(choiceQuestionIsGradable(q)).toBe(false);
  });

  it("treats scored multiple choice as gradable", () => {
    const q = {
      text: "Pick one",
      order: 1,
      correctIndex: 0,
      acceptAnyAnswer: false,
    } as AdminQuestion;
    expect(questionAcceptsAnyAnswer(q)).toBe(false);
    expect(choiceQuestionIsGradable(q)).toBe(true);
  });
});
