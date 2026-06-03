/**
 * Quiz questions as returned by the public API (admin-only fields stripped).
 */
export type QuestionType = "multiple_choice" | "true_false" | "rating" | "input";

export type InputValueMode = "text" | "number" | "multiline" | "mixed";

export interface InputRules {
  valueMode: InputValueMode;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface RatingConfig {
  min: number;
  max: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface QuestionOption {
  label: string;
  imageUrl?: string | null;
}

export interface Question {
  id?: string;
  text: string;
  type?: QuestionType;
  options?: QuestionOption[];
  inputRules?: InputRules;
  rating?: RatingConfig;
  order: number;
  /** Multiple choice only — players may select more than one option. */
  allowMultipleSelections?: boolean;
  /** When true, players may skip this question without answering. */
  optional?: boolean;
}

/** Full question document (admin / Firestore). */
export interface AdminQuestion extends Question {
  correctIndex?: number;
  correctIndices?: number[];
  correctAnswer?: string;
  correctRating?: number;
  /** When true, any valid choice is accepted and the question does not affect spin score. */
  acceptAnyAnswer?: boolean;
}

export type QuestionAnswerValue = number | number[] | string;

export function questionIsOptional(question: Question): boolean {
  return question.optional === true;
}

export function questionTypeOf(q: Question): QuestionType {
  return q.type ?? "multiple_choice";
}

export function defaultInputRules(): InputRules {
  return { valueMode: "text", placeholder: "Your answer..." };
}

export function defaultRatingConfig(): RatingConfig {
  return { min: 1, max: 5 };
}
