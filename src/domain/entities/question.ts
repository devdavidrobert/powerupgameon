import type {
  AdminQuestion,
  InputRules,
  Question,
  QuestionType,
  RatingConfig,
} from "@/types/question";

export type { AdminQuestion, InputRules, Question, QuestionType, RatingConfig };

export type CreateQuestionData = Omit<AdminQuestion, "id" | "order">;
export type UpdateQuestionData = Partial<CreateQuestionData>;
