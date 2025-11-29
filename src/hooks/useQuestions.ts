// src/hooks/useQuestions.ts
import { useState, useEffect } from "react";
import { questionService } from "@/services/questionService";
import type { Question } from "@/types";

export function useQuestions() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = questionService.subscribe((data) => {
      setQuestions(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return { questions, loading };
}