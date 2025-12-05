// src/services/submissionService.ts
import { db } from "@/lib/firebase";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

export const submissionService = {
  create: async (data: {
    fullName: string;
    score: number;
    total: number;
    percentage: number;
    prize: string;
    fingerprint: string;
    normalizedName: string;
  }) => {
    const { fingerprint } = data;

    const regRef = doc(db, "registrations", fingerprint);
    const submissionRef = doc(db, "submissions", fingerprint);

    const [regSnap, subSnap] = await Promise.all([
      getDoc(regRef),
      getDoc(submissionRef),
    ]);

    if (!regSnap.exists()) {
      throw new Error("No registration found. Please register first.");
    }

    if (subSnap.exists()) {
      throw new Error("You have already claimed your prize!");
    }

    await setDoc(submissionRef, {
      ...data,
      submittedAt: serverTimestamp(),
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
    });

    return submissionRef;
  },

  updatePrize: async (id: string, prize: string) => {
    await updateDoc(doc(db, "submissions", id), {
      prize,
      status: "completed",
    });
  },
};