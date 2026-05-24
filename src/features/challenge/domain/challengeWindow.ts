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
