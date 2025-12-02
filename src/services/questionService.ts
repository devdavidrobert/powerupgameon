// src/services/questionService.ts
import { db } from "@/lib/firebase";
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
import type { Question } from "@/types";

const col = collection(db, "questions");

export const questionService = {
  subscribe: (callback: (questions: Question[]) => void) => {
    const q = query(col, orderBy("order"));
    return onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Question));
      callback(data);
    });
  },
  create: async (data: Omit<Question, "id">) => {
    await addDoc(col, { ...data, createdAt: serverTimestamp() });
  },
  update: async (id: string, data: Partial<Question>) => {
    await updateDoc(doc(db, "questions", id), data);
  },
  delete: async (id: string) => {
    await deleteDoc(doc(db, "questions", id));
  },
};