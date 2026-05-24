export type ChallengeWindowStatus = "loading" | "not_started" | "open" | "ended" | "error";

export function parseChallengeTime(value: number | string | null | undefined): Date | null {
  if (value == null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function resolveChallengeWindowStatus(
  startTime: Date | null,
  endTime: Date | null,
  now: Date
): Exclude<ChallengeWindowStatus, "loading" | "error"> {
  if (endTime && now > endTime) return "ended";
  if (startTime && now < startTime) return "not_started";
  return "open";
}

export function statusFromApiErrorCode(
  code: string | undefined
): Extract<ChallengeWindowStatus, "not_started" | "ended"> | null {
  if (code === "CHALLENGE_NOT_STARTED") return "not_started";
  if (code === "CHALLENGE_ENDED") return "ended";
  return null;
}

export function parseChallengeStartTimeFromErrorData(
  data: Record<string, unknown> | undefined
): Date | null {
  if (!data) return null;
  return parseChallengeTime(data.challengeStartTime as number | string | null | undefined);
}
