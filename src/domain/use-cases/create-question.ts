import { createQuestion } from "@/infrastructure/firebase/question-repository";
import type { Question } from "../entities/question";

export async function addQuestion(question: Omit<Question, "id">) {
  await createQuestion(question);
}