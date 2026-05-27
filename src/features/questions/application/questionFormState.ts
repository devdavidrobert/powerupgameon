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

export type QuestionFormState = {
  text: string;
  type: QuestionType;
  options: QuestionOption[];
  correctIndex: number;
  correctAnswer: string;
  correctRating: number | null;
  acceptAnyAnswer: boolean;
  inputRules: AdminQuestion["inputRules"];
  rating: AdminQuestion["rating"];
};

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
    correctIndex: q.correctIndex ?? 0,
    correctAnswer: q.correctAnswer ?? "",
    correctRating: q.correctRating ?? null,
    acceptAnyAnswer: q.acceptAnyAnswer === true,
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
    correctAnswer: "",
    correctRating: null,
    acceptAnyAnswer: false,
    inputRules: defaultInputRules(),
    rating: defaultRatingConfig(),
  };
}

export function formStateToPayload(state: QuestionFormState): Partial<AdminQuestion> {
  const base = { text: state.text.trim(), type: state.type };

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
      const payload: Partial<AdminQuestion> = { ...base, rating: state.rating };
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
    default:
      if (state.acceptAnyAnswer) {
        return {
          ...base,
          options: optionsToPayload(state.options ?? []),
          acceptAnyAnswer: true,
        };
      }
      return {
        ...base,
        options: optionsToPayload(state.options ?? []),
        acceptAnyAnswer: false,
        correctIndex: state.correctIndex,
      };
  }
}
