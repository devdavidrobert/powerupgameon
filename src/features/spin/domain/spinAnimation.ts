export const HOLDING_DEG_PER_FRAME = 6;
export const LANDING_MS = 4000;
export const MIN_LANDING_MS = 3000;
export const LANDING_EASING = "cubic-bezier(0.17, 0.67, 0.12, 0.99)";
export const EXTRA_LANDING_LOOPS = 5;
export const IDEMPOTENT_HOLDING_MS = 500;

export function resolveLandingDuration(holdingElapsedMs: number): number {
  const scaled = LANDING_MS * Math.min(holdingElapsedMs / 2000, 1);
  return Math.max(MIN_LANDING_MS, scaled || LANDING_MS);
}
