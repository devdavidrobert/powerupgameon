/**
 * Quiz questions as returned by the public API (no correctIndex).
 */
export interface Question {
  id?: string;
  text: string;
  options: string[];
  order: number;
}

/** Full question document (admin / Firestore). */
export interface AdminQuestion extends Question {
  correctIndex: number;
}
