import type { AdminQuestion, QuestionOption, QuestionType } from "@/types/question";
import {
  defaultInputRules,
  defaultRatingConfig,
  questionTypeOf,
} from "@/types/question";
import {
  defaultTrueFalseOptions,
  emptyMultipleChoiceOptions,
  optionsToPayload,
  parseQuestionOptions,
} from "@/features/questions/domain/questionOptions";
import { ratingConfigWithLabels } from "@/features/questions/domain/ratingLabels";

export type QuestionFormState = {
  text: string;
  type: QuestionType;
  options: QuestionOption[];
  correctIndex: number;
  correctIndices: number[];
  allowMultipleSelections: boolean;
  correctAnswer: string;
  correctRating: number | null;
  acceptAnyAnswer: boolean;
  optional: boolean;
  inputRules: AdminQuestion["inputRules"];
  rating: AdminQuestion["rating"];
};

function correctIndicesFromQuestion(q: AdminQuestion): number[] {
  if (Array.isArray(q.correctIndices) && q.correctIndices.length > 0) {
    return [...q.correctIndices].sort((a, b) => a - b);
  }
  if (q.correctIndex != null && q.correctIndex >= 0) {
    return [q.correctIndex];
  }
  return [];
}

export function questionToFormState(q: AdminQuestion): QuestionFormState {
  const type = questionTypeOf(q);
  const parsed = parseQuestionOptions(q.options as unknown[]);

  let options: QuestionOption[];
  if (type === "true_false") {
    options = parsed.length >= 2 ? parsed : defaultTrueFalseOptions();
  } else if (type === "multiple_choice") {
    options = parsed.length ? parsed : emptyMultipleChoiceOptions();
    while (options.length < 4) {
      options.push({ label: "" });
    }
  } else {
    options = parsed;
  }

  return {
    text: q.text,
    type,
    options,
    correctIndex: q.correctIndex ?? correctIndicesFromQuestion(q)[0] ?? 0,
    correctIndices: correctIndicesFromQuestion(q),
    allowMultipleSelections: q.allowMultipleSelections === true,
    correctAnswer: q.correctAnswer ?? "",
    correctRating: q.correctRating ?? null,
    acceptAnyAnswer: q.acceptAnyAnswer === true,
    optional: q.optional === true,
    inputRules: q.inputRules ?? defaultInputRules(),
    rating: q.rating ?? defaultRatingConfig(),
  };
}

export function emptyFormState(order: number): QuestionFormState {
  void order;
  return {
    text: "",
    type: "multiple_choice",
    options: emptyMultipleChoiceOptions(),
    correctIndex: 0,
    correctIndices: [],
    allowMultipleSelections: false,
    correctAnswer: "",
    correctRating: null,
    acceptAnyAnswer: false,
    optional: false,
    inputRules: defaultInputRules(),
    rating: defaultRatingConfig(),
  };
}

export function formStateToPayload(state: QuestionFormState): Partial<AdminQuestion> {
  const base: Partial<AdminQuestion> = {
    text: state.text.trim(),
    type: state.type,
  };
  if (state.optional) {
    base.optional = true;
  }

  switch (state.type) {
    case "true_false": {
      const labels =
        state.options.length >= 2 ? state.options.slice(0, 2) : defaultTrueFalseOptions();
      if (state.acceptAnyAnswer) {
        return {
          ...base,
          options: optionsToPayload(labels),
          acceptAnyAnswer: true,
        };
      }
      return {
        ...base,
        options: optionsToPayload(labels),
        acceptAnyAnswer: false,
        correctIndex: state.correctIndex,
      };
    }
    case "rating": {
      const payload: Partial<AdminQuestion> = {
        ...base,
        rating: ratingConfigWithLabels(state.rating),
      };
      if (state.correctRating != null) {
        payload.correctRating = state.correctRating;
      }
      return payload;
    }
    case "input":
      return {
        ...base,
        inputRules: state.inputRules,
      };
    case "multiple_choice":
    default: {
      const optionsPayload = optionsToPayload(state.options ?? []);
      if (state.acceptAnyAnswer) {
        const payload: Partial<AdminQuestion> = {
          ...base,
          options: optionsPayload,
          acceptAnyAnswer: true,
        };
        if (state.allowMultipleSelections) {
          payload.allowMultipleSelections = true;
        }
        return payload;
      }
      if (state.allowMultipleSelections) {
        const indices =
          state.correctIndices.length > 0
            ? [...state.correctIndices].sort((a, b) => a - b)
            : [state.correctIndex];
        return {
          ...base,
          options: optionsPayload,
          acceptAnyAnswer: false,
          allowMultipleSelections: true,
          correctIndices: indices,
        };
      }
      return {
        ...base,
        options: optionsPayload,
        acceptAnyAnswer: false,
        correctIndex: state.correctIndex,
      };
    }
  }
}
