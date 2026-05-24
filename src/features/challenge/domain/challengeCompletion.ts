const CHALLENGE_COMPLETED_KEY = "steam_challenge_completed";

export function markChallengeCompleted(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(CHALLENGE_COMPLETED_KEY, "1");
}

export function hasCompletedChallenge(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(CHALLENGE_COMPLETED_KEY) === "1";
}

export function clearChallengeCompleted(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(CHALLENGE_COMPLETED_KEY);
}
