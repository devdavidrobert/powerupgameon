export interface Question {
    id?: string;
    text: string;
    options: string[];  // e.g. ["A. Option one", "B. Option two", ...]
    correctIndex: number;
    order: number;      // for sorting
    prize?: string;
    hasSpun: boolean;
  }
  
  export type CreateQuestionData = Omit<Question, "id" | "order">;
  export type UpdateQuestionData = Partial<CreateQuestionData>;