import type { SpinPrize } from "@/services/submissionService";
import type { Prize } from "@/types/prize";
import { EXTRA_LANDING_LOOPS } from "./spinAnimation";
import { SpinSegmentMismatchError } from "./spinErrors";

export function validatePrizeIds(prizes: Prize[]): void {
  const missing = prizes.filter((p) => !p.id?.trim());
  if (missing.length > 0) {
    throw new SpinSegmentMismatchError(
      "missing",
      prizes.map((p) => p.id).filter(Boolean)
    );
  }
}

export function resolveSegmentIndex(prizes: Prize[], spinPrize: SpinPrize): number {
  const idx = prizes.findIndex((p) => p.id === spinPrize.id);
  if (idx < 0) {
    throw new SpinSegmentMismatchError(
      spinPrize.id,
      prizes.map((p) => p.id)
    );
  }
  return idx;
}

export function computeLandingRotation(
  currentRotation: number,
  segmentIndex: number,
  segmentCount: number,
  extraLoops = EXTRA_LANDING_LOOPS
): number {
  const segmentAngle = 360 / Math.max(segmentCount, 1);
  const winningAngle = segmentIndex * segmentAngle + segmentAngle / 2;
  const targetOffset = (360 - winningAngle) % 360;
  const currentNormalized = ((currentRotation % 360) + 360) % 360;
  const delta = (targetOffset - currentNormalized + 360) % 360;
  const extraRotation = extraLoops * 360;
  return currentRotation + extraRotation + delta;
}
