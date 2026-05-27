import { clearChallengeProgress } from "./challengeProgress";

const CHALLENGE_COMPLETED_KEY = "steam_challenge_completed";
/** Must match `SPIN_TOKEN_KEY` in spin feature — player holds this until the wheel spin finishes. */
const SPIN_TOKEN_KEY = "steam_spin_token";

export function markChallengeCompleted(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(CHALLENGE_COMPLETED_KEY, "1");
  clearChallengeProgress();
}

export function hasCompletedChallenge(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(CHALLENGE_COMPLETED_KEY) === "1";
}

export function hasPendingSpin(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(sessionStorage.getItem(SPIN_TOKEN_KEY));
}

/** Block replay on the challenge page, but not while the player is en route to spin. */
export function shouldBlockChallengeReplay(): boolean {
  return hasCompletedChallenge() && !hasPendingSpin();
}

export function clearChallengeCompleted(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(CHALLENGE_COMPLETED_KEY);
}
