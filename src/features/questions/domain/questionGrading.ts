import type { AdminQuestion } from "@/types/question";

export function questionAcceptsAnyAnswer(q: AdminQuestion): boolean {
  return q.acceptAnyAnswer === true;
}

export function choiceQuestionIsGradable(q: AdminQuestion): boolean {
  return !questionAcceptsAnyAnswer(q);
}
