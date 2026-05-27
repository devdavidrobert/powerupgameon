import type { Question, QuestionType } from "@/types/question";
import { defaultInputRules, defaultRatingConfig } from "@/types/question";
import {
  defaultTrueFalseOptions,
  parseQuestionOptions,
} from "./questionOptions";

/** Infer type for legacy Firestore rows missing `type`. */
export function resolveQuestionType(q: Question): QuestionType {
  if (q.type) return q.type;
  if (q.rating != null) return "rating";
  if (q.inputRules != null) return "input";
  const opts = q.options ?? [];
  if (opts.length === 2) {
    const normalized = opts.map((o) => o.label.trim().toLowerCase());
    if (normalized.includes("true") && normalized.includes("false")) {
      return "true_false";
    }
  }
  return "multiple_choice";
}

/** Ensure public/admin UI always receives fields required for the resolved type. */
export function normalizeQuestion(q: Question): Question {
  const type = resolveQuestionType(q);

  switch (type) {
    case "true_false": {
      const parsed = parseQuestionOptions(q.options as unknown[]);
      return {
        ...q,
        type,
        options: parsed.length >= 2 ? parsed : defaultTrueFalseOptions(),
      };
    }
    case "rating": {
      const rating = q.rating ?? defaultRatingConfig();
      return {
        ...q,
        type,
        rating: {
          min: rating.min ?? 1,
          max: rating.max ?? 5,
          minLabel: rating.minLabel,
          maxLabel: rating.maxLabel,
        },
      };
    }
    case "input":
      return {
        ...q,
        type,
        inputRules: q.inputRules ?? defaultInputRules(),
      };
    case "multiple_choice":
    default:
      return {
        ...q,
        type: "multiple_choice",
        options: parseQuestionOptions(q.options as unknown[]),
      };
  }
}

export function normalizeQuestionList(questions: Question[] | undefined | null): Question[] {
  return (questions ?? []).map(normalizeQuestion);
}
