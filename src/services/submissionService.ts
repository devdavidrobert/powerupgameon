// src/services/submissionService.ts
import { db } from "@/lib/firebase";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getSessionId } from "@/lib/session";

export const submissionService = {
  create: async (data: {
    fullName: string;
    score: number;
    total: number;
    percentage: number;
    normalizedName: string;
    prize?: string;
  }) => {
    const sessionId = getSessionId();
    if (!sessionId) throw new Error("Session expired. Please restart.");

    const sessionRef = doc(db, "sessions", sessionId);
    const submissionRef = doc(db, "submissions", sessionId);

    const [sessionSnap, submissionSnap] = await Promise.all([
      getDoc(sessionRef),
      getDoc(submissionRef),
    ]);

    if (!sessionSnap.exists()) {
      throw new Error("No registration found. Please start again.");
    }

    if (submissionSnap.exists()) {
      // If submission exists, we just return it to be safe (idempotent)
      return submissionRef;
    }

    // REMOVED: The check for percentage < 75 is removed 
    // because we now record "Failed" attempts for analytics/security.

    // Mark as played
    await setDoc(sessionRef, {
      hasPlayed: true,
      playedAt: serverTimestamp(),
      score: data.score,
      percentage: data.percentage,
    }, { merge: true });

    // Create submission
    await setDoc(submissionRef, {
      ...data,
      sessionId,
      submittedAt: serverTimestamp(),
      userAgent: navigator?.userAgent || "unknown",
    });

    return submissionRef;
  },

  updatePrize: async (sessionId: string, prize: string) => {
    const submissionRef = doc(db, "submissions", sessionId);
    const sessionRef = doc(db, "sessions", sessionId);

    await Promise.all([
      updateDoc(submissionRef, {
        prize,
        status: "completed",
        finalizedAt: serverTimestamp(),
      }),
      updateDoc(sessionRef, {
        prize,
        status: "completed",
      }),
    ]);
  },
};