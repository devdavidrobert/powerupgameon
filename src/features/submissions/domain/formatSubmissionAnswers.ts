import type { Question } from "@/types/question";
import { resolveQuestionType } from "@/features/questions/domain/normalizeQuestion";
import { parseQuestionOptions } from "@/features/questions/domain/questionOptions";

export type FormattedSubmissionAnswer = {
  questionIndex: number;
  questionText: string;
  answerLabel: string;
};

function optionLabelAt(question: Question, index: number): string {
  const options = parseQuestionOptions(question.options as unknown as unknown[]);
  const option = options[index];
  if (option?.label?.trim()) return option.label.trim();
  return `Option ${index + 1}`;
}

function indicesFromStoredAnswer(answer: unknown): number[] | null {
  if (Array.isArray(answer)) {
    const indices = answer.filter((v): v is number => typeof v === "number");
    return indices.length > 0 ? indices : null;
  }
  if (answer && typeof answer === "object" && "selected" in answer) {
    const selected = (answer as { selected: unknown }).selected;
    if (Array.isArray(selected)) {
      const indices = selected.filter((v): v is number => typeof v === "number");
      return indices.length > 0 ? indices : null;
    }
  }
  return null;
}

export function formatStoredAnswerLabel(question: Question, answer: unknown): string {
  if (answer === null || answer === undefined) {
    return "Skipped";
  }

  const type = resolveQuestionType(question);

  if (type === "input") {
    if (typeof answer === "string") {
      const trimmed = answer.trim();
      return trimmed.length > 0 ? trimmed : "Skipped";
    }
    return String(answer);
  }

  if (type === "rating") {
    if (typeof answer === "number") return String(answer);
    if (typeof answer === "string" && answer.trim()) return answer.trim();
    return String(answer);
  }

  // multiple_choice / true_false
  const multi = indicesFromStoredAnswer(answer);
  if (multi) {
    return multi.map((i) => optionLabelAt(question, i)).join(", ");
  }

  if (typeof answer === "number") {
    return optionLabelAt(question, answer);
  }

  if (typeof answer === "string" && answer.trim()) {
    return answer.trim();
  }

  return String(answer);
}

/**
 * Maps a submission's stored `answers` array to readable Q&A lines.
 *
 * `answers[i]` was collected against `questions[i]` as presented at quiz time
 * (and scored the same way). Do not re-sort questions here — that would break
 * the index pairing. Callers should pass questions in API/quiz list order.
 */
export function formatSubmissionAnswers(
  questions: Question[],
  answers: unknown[] | null | undefined
): FormattedSubmissionAnswer[] {
  if (!answers || answers.length === 0) return [];

  return answers.map((answer, index) => {
    const question = questions[index];
    const questionText = question?.text?.trim() || `Question ${index + 1}`;
    const answerLabel = question
      ? formatStoredAnswerLabel(question, answer)
      : answer === null || answer === undefined
        ? "Skipped"
        : typeof answer === "object"
          ? JSON.stringify(answer)
          : String(answer);

    return {
      questionIndex: index,
      questionText,
      answerLabel,
    };
  });
}
