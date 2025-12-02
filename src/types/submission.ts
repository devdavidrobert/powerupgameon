// src/types/submission.ts
import { Timestamp } from "firebase/firestore";

export interface Submission {
  id: string;
  fullName: string;
  score: number;
  total: number;
  percentage: number;
  prize: string | null;
  sessionToken: string;
  submittedAt: Timestamp;
}