import type { Question, QuestionType } from "@/types/question";
import { defaultInputRules, defaultRatingConfig } from "@/types/question";

const TRUE_FALSE_OPTIONS = ["True", "False"];

/** Infer type for legacy Firestore rows missing `type`. */
export function resolveQuestionType(q: Question): QuestionType {
  if (q.type) return q.type;
  if (q.rating != null) return "rating";
  if (q.inputRules != null) return "input";
  const opts = q.options ?? [];
  if (opts.length === 2) {
    const normalized = opts.map((o) => o.trim().toLowerCase());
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
    case "true_false":
      return {
        ...q,
        type,
        options:
          q.options && q.options.length >= 2 ? q.options : [...TRUE_FALSE_OPTIONS],
      };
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
        options: Array.isArray(q.options) ? q.options : [],
      };
  }
}

export function normalizeQuestionList(questions: Question[] | undefined | null): Question[] {
  return (questions ?? []).map(normalizeQuestion);
}
