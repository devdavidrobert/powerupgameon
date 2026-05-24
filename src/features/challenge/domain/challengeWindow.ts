export type ChallengeWindowStatus =
  | "loading"
  | "not_started"
  | "open"
  | "ended"
  | "error"
  | "campaign_required"
  | "campaign_not_active"
  | "already_completed";

export function parseChallengeTime(value: number | string | null | undefined): Date | null {
  if (value == null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function statusFromApiErrorCode(
  code: string | undefined
): Extract<ChallengeWindowStatus, "not_started" | "ended" | "campaign_required" | "campaign_not_active"> | null {
  if (code === "CHALLENGE_NOT_STARTED") return "not_started";
  if (code === "CHALLENGE_ENDED") return "ended";
  if (code === "CAMPAIGN_REQUIRED") return "campaign_required";
  if (code === "CAMPAIGN_NOT_ACTIVE") return "campaign_not_active";
  return null;
}

export function parseChallengeStartTimeFromErrorData(
  data: Record<string, unknown> | undefined
): Date | null {
  if (!data) return null;
  return parseChallengeTime(data.challengeStartTime as number | string | null | undefined);
}
