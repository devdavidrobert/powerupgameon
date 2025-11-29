// src/services/submissionService.ts
import { db } from "@/lib/firebase";
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  serverTimestamp, 
  DocumentReference 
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
  }): Promise<DocumentReference> => {
    const { fingerprint } = data;

    // 1. Check Registration by ID (Gatekeeper 1)
    // Since registration now uses fingerprint as ID, we check directly
    const regRef = doc(db, "registrations", fingerprint);
    const regSnap = await getDoc(regRef);

    if (!regSnap.exists()) {
      throw new Error("No registration found. Please register to play.");
    }

    // 2. Check Submission by ID (Gatekeeper 2)
    const submissionRef = doc(db, "submissions", fingerprint);
    const submissionDoc = await getDoc(submissionRef);

    if (submissionDoc.exists()) {
      throw new Error("You have already claimed a prize!");
    }

    // 3. Create Submission
    await setDoc(submissionRef, {
      ...data,
      submittedAt: serverTimestamp(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
    });

    return submissionRef;
  },

  updatePrize: async (id: string, prize: string) => {
    await updateDoc(doc(db, "submissions", id), { 
      prize, 
      status: "completed" 
    });
  },
};