import { subscribeToQuestions } from "@/infrastructure/firebase/question-repository";
import type { Question } from "../entities/question";

export function getQuestionsLive(
  onUpdate: (questions: Question[]) => void
) {
  return subscribeToQuestions(onUpdate);
}