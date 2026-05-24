// src/hooks/useQuestions.ts
import { useState, useEffect } from "react";
import { useChallengeProbe } from "@/features/challenge/presentation/ChallengeGate";
import { questionService } from "@/services/questionService";
import type { Question } from "@/types";

export function useQuestions(campaignSlug?: string) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const { reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed } =
    useChallengeProbe();

  useEffect(() => {
    let cancelled = false;

    // Safety timeout: if the API takes longer than 10 s (e.g. Render cold-start),
    // unblock the UI rather than leaving users on the loading screen forever.
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 10_000);

    questionService
      .getAll(campaignSlug)
      .then((data) => {
        if (!cancelled) {
          setQuestions(data);
          reportChallengeReady();
        }
      })
      .catch((err) => {
        if (!reportChallengeApiError(err)) {
          reportChallengeProbeFailed();
        }
        if (!cancelled) setQuestions([]);
      })
      .finally(() => {
        if (!cancelled) {
          clearTimeout(safetyTimer);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, [campaignSlug, reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed]);

  return { questions, loading };
}