// src/infrastructure/firebase/question-repository.ts
import { db } from "@/infrastructure/firebase/firebase";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import type { Question } from "@/domain/entities/question";

const QUESTIONS_COLLECTION = "questions";

export const questionsCollection = collection(db, QUESTIONS_COLLECTION);

export async function createQuestion(data: Omit<Question, "id">) {
  return await addDoc(questionsCollection, {
    ...data,
    createdAt: serverTimestamp(),
  });
}

export async function updateQuestion(id: string, data: Partial<Question>) {
  const ref = doc(db, QUESTIONS_COLLECTION, id);
  await updateDoc(ref, data);
}

export async function deleteQuestion(id: string) {
  const ref = doc(db, QUESTIONS_COLLECTION, id);
  await deleteDoc(ref);
}

// Real-time listener (used in both pages)
export function subscribeToQuestions(
  callback: (questions: Question[]) => void
) {
  const q = query(questionsCollection, orderBy("order"));
  return onSnapshot(q, (snapshot) => {
    const questions = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Question[];
    callback(questions);
  });
}