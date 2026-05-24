import type { InputRules, Question, QuestionAnswerValue } from "@/types/question";
import { resolveQuestionType } from "./normalizeQuestion";

export function createEmptyAnswers(count: number): Array<QuestionAnswerValue | null> {
  return new Array(count).fill(null);
}

export function isQuestionAnswered(
  question: Question,
  answer: QuestionAnswerValue | null
): boolean {
  if (answer === null) return false;

  switch (resolveQuestionType(question)) {
    case "input":
      return typeof answer === "string" && answer.trim().length > 0;
    case "rating":
      return typeof answer === "number";
    case "true_false":
    case "multiple_choice":
    default:
      return typeof answer === "number" && answer >= 0;
  }
}

export function validateInputAnswer(text: string, rules?: InputRules): string | null {
  const trimmed = text.trim();
  if (!trimmed) return "Please enter an answer.";

  const mode = rules?.valueMode ?? "text";

  if (rules?.minLength != null && trimmed.length < rules.minLength) {
    return `Answer must be at least ${rules.minLength} characters.`;
  }
  if (rules?.maxLength != null && trimmed.length > rules.maxLength) {
    return `Answer must be at most ${rules.maxLength} characters.`;
  }

  if (mode === "number") {
    const num = Number(trimmed);
    if (Number.isNaN(num)) return "Please enter a valid number.";
    if (rules?.min != null && num < rules.min) {
      return `Number must be at least ${rules.min}.`;
    }
    if (rules?.max != null && num > rules.max) {
      return `Number must be at most ${rules.max}.`;
    }
  }

  if (mode === "mixed") {
    const hasLetter = /[a-zA-Z]/.test(trimmed);
    const hasDigit = /\d/.test(trimmed);
    if (!hasLetter || !hasDigit) {
      return "Answer must include both letters and numbers.";
    }
  }

  return null;
}

export function questionPromptLabel(question: Question): string {
  switch (resolveQuestionType(question)) {
    case "input":
      return "Enter your answer";
    case "rating":
      return "Select a rating";
    case "true_false":
      return "True or false";
    case "multiple_choice":
    default:
      return "Select the correct answer";
  }
}
