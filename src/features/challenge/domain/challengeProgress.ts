import type { QuestionAnswerValue } from "@/types/question";

const PROGRESS_KEY = "steam_challenge_progress";

export type ChallengeStage = "name" | "quiz";

export interface ChallengeProgress {
  campaignSlug: string;
  stage: ChallengeStage;
  firstName?: string;
  lastName?: string;
  answers?: Array<QuestionAnswerValue | null>;
  questionIndex?: number;
  registered?: boolean;
}

function isAnswerValue(value: unknown): value is QuestionAnswerValue {
  return (
    typeof value === "number" ||
    typeof value === "string" ||
    (Array.isArray(value) && value.every((item) => typeof item === "number"))
  );
}

function parseProgress(raw: unknown, campaignSlug: string): ChallengeProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  if (record.campaignSlug !== campaignSlug) return null;

  const stage = record.stage === "quiz" ? "quiz" : record.stage === "name" ? "name" : null;
  if (!stage) return null;

  const firstName = typeof record.firstName === "string" ? record.firstName : undefined;
  const lastName = typeof record.lastName === "string" ? record.lastName : undefined;
  const registered = record.registered === true;

  let answers: Array<QuestionAnswerValue | null> | undefined;
  if (Array.isArray(record.answers)) {
    answers = record.answers.map((value) =>
      value === null ? null : isAnswerValue(value) ? value : null
    );
  }

  let questionIndex: number | undefined;
  if (typeof record.questionIndex === "number" && Number.isFinite(record.questionIndex)) {
    questionIndex = Math.max(0, Math.floor(record.questionIndex));
  }

  return {
    campaignSlug,
    stage,
    firstName,
    lastName,
    answers,
    questionIndex,
    registered,
  };
}

export function saveChallengeProgress(progress: ChallengeProgress): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

export function loadChallengeProgress(campaignSlug: string): ChallengeProgress | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(PROGRESS_KEY);
  if (!raw) return null;

  try {
    return parseProgress(JSON.parse(raw), campaignSlug.trim());
  } catch {
    return null;
  }
}

export function clearChallengeProgress(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(PROGRESS_KEY);
}

/** Resume the quiz when the player registered before an interruption. */
export function shouldResumeQuiz(progress: ChallengeProgress | null): progress is ChallengeProgress {
  return Boolean(progress?.registered && progress.stage === "quiz");
}

/** Avoid persisting quiz progress before saved answers are hydrated on refresh. */
export function shouldPersistChallengeProgress(
  stage: ChallengeStage,
  questionCount: number,
  answerCount: number
): boolean {
  if (stage !== "quiz") return true;
  return questionCount > 0 && answerCount === questionCount;
}
