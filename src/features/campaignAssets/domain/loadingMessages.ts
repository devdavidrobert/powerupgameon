export type LoadingSplashVariant = "assets" | "challenge" | "gate";

export const LOADING_SPLASH_HEADLINES: Record<LoadingSplashVariant, string> = {
  assets: "Powering Up",
  challenge: "Almost Game On",
  gate: "Checking In",
};

export const LOADING_SPLASH_MESSAGES: Record<LoadingSplashVariant, readonly string[]> = {
  assets: [
    "Warming up the question engine…",
    "Polishing the prize wheel…",
    "Loading logos, prizes, and good vibes…",
    "Fetching the visuals — worth the wait!",
    "Tuning up your spin moment…",
    "Making every pixel game-day ready…",
    "Almost there — stay sharp!",
  ],
  challenge: [
    "Shuffling your challenge deck…",
    "Calibrating the scoreboard…",
    "Finding the questions that matter…",
    "Stretching before the first question…",
    "Your brain cells are about to get a workout…",
    "Good things take a second — great scores take focus!",
  ],
  gate: [
    "Syncing with the event clock…",
    "Making sure the doors are open…",
    "Verifying your challenge window…",
    "One moment while we check the schedule…",
    "Hang tight — we're confirming game time!",
  ],
};

export function pickLoadingMessageIndex(
  variant: LoadingSplashVariant,
  previousIndex: number
): number {
  const messages = LOADING_SPLASH_MESSAGES[variant];
  if (messages.length <= 1) return 0;
  let next = Math.floor(Math.random() * messages.length);
  while (next === previousIndex) {
    next = Math.floor(Math.random() * messages.length);
  }
  return next;
}

export function initialLoadingMessageIndex(variant: LoadingSplashVariant): number {
  const messages = LOADING_SPLASH_MESSAGES[variant];
  return Math.floor(Math.random() * messages.length);
}
