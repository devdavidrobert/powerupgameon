import type { InputRules, Question, QuestionAnswerValue } from "@/types/question";
import { questionIsOptional } from "@/types/question";
import { resolveQuestionType } from "./normalizeQuestion";

export function questionAllowsMultipleSelections(question: Question): boolean {
  return resolveQuestionType(question) === "multiple_choice" && question.allowMultipleSelections === true;
}

export function canProceedFromQuestion(
  question: Question,
  answer: QuestionAnswerValue | null
): boolean {
  if (questionIsOptional(question)) return true;
  return isQuestionAnswered(question, answer);
}

export function allRequiredQuestionsAnswered(
  questions: Question[],
  answers: Array<QuestionAnswerValue | null>
): boolean {
  return questions.every((question, index) => canProceedFromQuestion(question, answers[index] ?? null));
}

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
    case "multiple_choice":
      if (questionAllowsMultipleSelections(question)) {
        return Array.isArray(answer) && answer.length > 0;
      }
      return typeof answer === "number" && answer >= 0;
    case "true_false":
    default:
      return typeof answer === "number" && answer >= 0;
  }
}

export function toggleMultiSelectIndex(
  current: QuestionAnswerValue | null,
  index: number
): number[] | null {
  const selected = Array.isArray(current) ? [...current] : [];
  const pos = selected.indexOf(index);
  if (pos >= 0) {
    selected.splice(pos, 1);
  } else {
    selected.push(index);
  }
  selected.sort((a, b) => a - b);
  return selected.length > 0 ? selected : null;
}

export function toggleSingleSelectIndex(
  current: QuestionAnswerValue | null,
  index: number
): QuestionAnswerValue | null {
  if (typeof current === "number" && current === index) {
    return null;
  }
  return index;
}

export function toggleRatingValue(
  current: QuestionAnswerValue | null,
  rating: number
): QuestionAnswerValue | null {
  if (typeof current === "number" && current === rating) {
    return null;
  }
  return rating;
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

/** Player quiz UI no longer shows type/helper headers above the question text. */
export function questionPromptLabel(_question: Question): string | null {
  return null;
}
