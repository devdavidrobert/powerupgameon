export const DEFAULT_IP_RATE_LIMIT_WINDOW_SECS = 60 * 60;
export const MIN_IP_RATE_LIMIT_WINDOW_SECS = 60;
export const MAX_IP_RATE_LIMIT_WINDOW_SECS = 7 * 24 * 60 * 60;

export function ipRateLimitMinutesFromSecs(secs?: number | null): number {
  const resolved = secs ?? DEFAULT_IP_RATE_LIMIT_WINDOW_SECS;
  return Math.round(resolved / 60);
}

export function ipRateLimitSecsFromMinutes(minutes: number): number {
  return Math.round(minutes * 60);
}

export function validateIpRateLimitMinutes(minutes: number): string | null {
  if (!Number.isFinite(minutes)) return "Enter a valid cooldown duration.";
  const secs = ipRateLimitSecsFromMinutes(minutes);
  if (secs < MIN_IP_RATE_LIMIT_WINDOW_SECS) {
    return "Cooldown must be at least 1 minute.";
  }
  if (secs > MAX_IP_RATE_LIMIT_WINDOW_SECS) {
    return "Cooldown cannot exceed 7 days.";
  }
  return null;
}
