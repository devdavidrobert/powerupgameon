"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/apiClient";
import { getCampaignSlug } from "@/lib/campaign";
import { clearSession } from "@/lib/session";
import ConfettiEffect from "@/components/shared/ConfettiEffect";
import { submissionService, type SpinResponseData } from "@/services/submissionService";
import type { Prize } from "@/types/prize";
import {
  HOLDING_DEG_PER_FRAME,
  IDEMPOTENT_HOLDING_MS,
  LANDING_EASING,
  resolveLandingDuration,
} from "../domain/spinAnimation";
import {
  SpinCampaignMismatchError,
  SpinSegmentMismatchError,
  SPIN_SEGMENT_MISMATCH_MESSAGE,
} from "../domain/spinErrors";
import {
  computeLandingRotation,
  resolveSegmentIndex,
  validatePrizeIds,
} from "../domain/spinWheelRotation";

export type SpinPhase = "idle" | "holding" | "landing" | "done";

export const SPIN_TOKEN_KEY = "steam_spin_token";
export const SPIN_DISPLAY_KEY = "steam_spin_display";

export interface SpinDisplayInfo {
  name: string;
  score: number;
  total: number;
}

export interface UseSpinWheelResult {
  phase: SpinPhase;
  rotation: number;
  transitionMs: number;
  transitionEasing: string;
  isInteractionLocked: boolean;
  buttonLabel: string;
  error: string;
  prize: string | null;
  wonPrizeObj: Prize | null;
  display: SpinDisplayInfo;
  spin: () => void;
}

function readDisplayFromSession(): SpinDisplayInfo {
  if (typeof window === "undefined") {
    return { name: "Challenger", score: 0, total: 10 };
  }
  const raw = sessionStorage.getItem(SPIN_DISPLAY_KEY);
  if (!raw) return { name: "Challenger", score: 0, total: 10 };
  try {
    const j = JSON.parse(raw) as { name?: string; score?: number; total?: number };
    return {
      name: j.name ?? "Challenger",
      score: typeof j.score === "number" ? j.score : 0,
      total: typeof j.total === "number" ? j.total : 10,
    };
  } catch {
    return { name: "Challenger", score: 0, total: 10 };
  }
}

function assertCampaignMatch(result: SpinResponseData): void {
  const slug = getCampaignSlug();
  if (slug && result.campaignSlug !== slug) {
    throw new SpinCampaignMismatchError(slug, result.campaignSlug);
  }
}

export function useSpinWheel(prizes: Prize[]): UseSpinWheelResult {
  const [phase, setPhase] = useState<SpinPhase>("idle");
  const [rotation, setRotation] = useState(0);
  const [transitionMs, setTransitionMs] = useState(0);
  const [error, setError] = useState("");
  const [prize, setPrize] = useState<string | null>(null);
  const [wonPrizeObj, setWonPrizeObj] = useState<Prize | null>(null);
  const [display, setDisplay] = useState<SpinDisplayInfo>({
    name: "Challenger",
    score: 0,
    total: 10,
  });

  useEffect(() => {
    setDisplay(readDisplayFromSession());
  }, []);

  const rotationRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const spinInFlightRef = useRef(false);
  const holdingStartedAtRef = useRef(0);
  const landingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sortedPrizesRef = useRef<Prize[]>([]);

  useEffect(() => {
    sortedPrizesRef.current = [...prizes].sort((a, b) => a.order - b.order);
  }, [prizes]);

  const stopHoldingAnimation = useCallback(() => {
    if (rafIdRef.current != null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const clearSessionKeys = useCallback(() => {
    sessionStorage.removeItem(SPIN_TOKEN_KEY);
    sessionStorage.removeItem(SPIN_DISPLAY_KEY);
    clearSession();
  }, []);

  const finishDone = useCallback(
    (won: Prize, prizeName: string, isRealPrize: boolean) => {
      setWonPrizeObj(won);
      setPrize(prizeName);
      setPhase("done");
      spinInFlightRef.current = false;
      if (isRealPrize) {
        ConfettiEffect.trigger();
      }
      clearSessionKeys();
    },
    [clearSessionKeys]
  );

  const onApiResolved = useCallback(
    (result: SpinResponseData, sorted: Prize[]) => {
      assertCampaignMatch(result);

      const capturedRotation = rotationRef.current;
      stopHoldingAnimation();

      const segmentIndex = resolveSegmentIndex(sorted, result.prize);
      const holdingElapsed = Date.now() - holdingStartedAtRef.current;
      const landingMs = resolveLandingDuration(holdingElapsed);
      const finalRotation = computeLandingRotation(
        capturedRotation,
        segmentIndex,
        sorted.length
      );

      rotationRef.current = finalRotation;
      setRotation(finalRotation);
      setTransitionMs(landingMs);
      setPhase("landing");

      if (landingTimerRef.current) {
        clearTimeout(landingTimerRef.current);
      }
      landingTimerRef.current = setTimeout(() => {
        const wonItem = sorted[segmentIndex];
        finishDone(wonItem, result.prize.name, result.prize.isRealPrize);
      }, landingMs + 50);
    },
    [finishDone, stopHoldingAnimation]
  );

  const startHoldingAnimation = useCallback(() => {
    holdingStartedAtRef.current = Date.now();
    setTransitionMs(0);
    setPhase("holding");

    const tick = () => {
      rotationRef.current += HOLDING_DEG_PER_FRAME;
      setRotation(rotationRef.current);
      rafIdRef.current = requestAnimationFrame(tick);
    };
    rafIdRef.current = requestAnimationFrame(tick);
  }, []);

  const resetToIdle = useCallback(() => {
    stopHoldingAnimation();
    spinInFlightRef.current = false;
    setPhase("idle");
  }, [stopHoldingAnimation]);

  const spin = useCallback(async () => {
    if (phase !== "idle" || spinInFlightRef.current) return;

    const spinToken =
      typeof window !== "undefined" ? sessionStorage.getItem(SPIN_TOKEN_KEY) || "" : "";
    if (!spinToken) {
      setError("Session expired. Please start again from the quiz.");
      return;
    }

    const sorted = sortedPrizesRef.current;
    if (sorted.length === 0) {
      setError("No prizes configured for this wheel.");
      return;
    }

    try {
      validatePrizeIds(sorted);
    } catch {
      setError(SPIN_SEGMENT_MISMATCH_MESSAGE);
      return;
    }

    spinInFlightRef.current = true;
    setError("");
    startHoldingAnimation();

    try {
      const result = await submissionService.spin(spinToken);

      if (result.idempotent) {
        stopHoldingAnimation();
        await new Promise((r) => setTimeout(r, IDEMPOTENT_HOLDING_MS));
        onApiResolved(result, sorted);
        return;
      }

      onApiResolved(result, sorted);
    } catch (err) {
      stopHoldingAnimation();
      spinInFlightRef.current = false;
      setPhase("idle");

      if (err instanceof SpinSegmentMismatchError) {
        setError(SPIN_SEGMENT_MISMATCH_MESSAGE);
        return;
      }
      if (err instanceof SpinCampaignMismatchError) {
        setError("Campaign mismatch. Please return to the quiz and try again.");
        return;
      }
      if (err instanceof ApiError) {
        if (err.code === "SPIN_TOKEN_INVALID" || err.code === "SPIN_TOKEN_REQUIRED") {
          setError("Your spin token expired. Please return to the quiz and try again.");
          return;
        }
        if (err.code === "SPIN_TOKEN_ALREADY_USED") {
          setError("This spin has already been used.");
          return;
        }
        if (err.code === "GEO_OUTSIDE_ZONE") {
          setError("You are outside the allowed challenge zone.");
          return;
        }
        if (err.code === "NO_CONSOLATION_PRIZES") {
          setError("The wheel is missing a consolation prize. Please contact the event team.");
          return;
        }
        if (err.code === "SPIN_POOL_EMPTY") {
          setError("No prizes are available right now. Please try again later.");
          return;
        }
        if (err.code === "RATE_LIMITED") {
          setError(err.message || "Too many spin attempts. Please wait and try again.");
          return;
        }
        setError(err.message);
        return;
      }
      setError("Spin failed. Please check your connection and try again.");
    }
  }, [onApiResolved, phase, startHoldingAnimation, stopHoldingAnimation]);

  useEffect(() => {
    return () => {
      stopHoldingAnimation();
      if (landingTimerRef.current) {
        clearTimeout(landingTimerRef.current);
      }
    };
  }, [stopHoldingAnimation]);

  const isInteractionLocked = phase === "holding" || phase === "landing" || phase === "done";
  const buttonLabel =
    phase === "holding" || phase === "landing"
      ? "Spinning..."
      : phase === "done"
        ? "Prize Claimed"
        : "Spin Wheel to Get Some Goodies";

  return {
    phase,
    rotation,
    transitionMs,
    transitionEasing: phase === "landing" ? LANDING_EASING : "none",
    isInteractionLocked,
    buttonLabel,
    error,
    prize,
    wonPrizeObj,
    display,
    spin,
  };
}
