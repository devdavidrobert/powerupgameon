// src/types/question.ts
export interface Question {
    id?: string;
    text: string;
    options: string[];
    correctIndex: number;
    order: number;
  }