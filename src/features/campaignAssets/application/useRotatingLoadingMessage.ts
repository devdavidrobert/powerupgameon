"use client";

import { useEffect, useState } from "react";
import {
  initialLoadingMessageIndex,
  LOADING_SPLASH_MESSAGES,
  pickLoadingMessageIndex,
  type LoadingSplashVariant,
} from "../domain/loadingMessages";

const ROTATION_INTERVAL_MS = 2_800;

export function useRotatingLoadingMessage(variant: LoadingSplashVariant) {
  // Start at 0 so SSR and the first client render match (Math.random() caused hydration #418).
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(initialLoadingMessageIndex(variant));
  }, [variant]);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => pickLoadingMessageIndex(variant, current));
    }, ROTATION_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [variant]);

  return LOADING_SPLASH_MESSAGES[variant][index] ?? LOADING_SPLASH_MESSAGES[variant][0];
}
