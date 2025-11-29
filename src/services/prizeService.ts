// src/services/prizeService.ts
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
import type { Prize } from "@/types";

const col = collection(db, "prizes");

export const prizeService = {
  subscribe: (callback: (prizes: Prize[]) => void) => {
    const q = query(col, orderBy("order"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Prize)));
    });
  },
  create: async (name: string) => {
    await addDoc(col, { name, order: Date.now(), createdAt: serverTimestamp() });
  },
  update: async (id: string, name: string) => {
    await updateDoc(doc(db, "prizes", id), { name });
  },
  delete: async (id: string) => {
    await deleteDoc(doc(db, "prizes", id));
  },
};