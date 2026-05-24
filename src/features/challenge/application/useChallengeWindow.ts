"use client";

import { useCallback, useEffect, useState } from "react";
import { settingsService } from "@/services/settingsService";
import {
  parseChallengeTime,
  resolveChallengeWindowStatus,
  type ChallengeWindowStatus,
} from "../domain/challengeWindow";

const SETTINGS_POLL_MS = 120_000;
const SETTINGS_SAFETY_MS = 10_000;

export function useChallengeWindow(campaignSlug?: string) {
  const [status, setStatus] = useState<ChallengeWindowStatus>("loading");
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [now, setNow] = useState(() => new Date());

  const refresh = useCallback(async () => {
    const safetyTimer = setTimeout(() => {
      setStatus((current) => (current === "loading" ? "error" : current));
    }, SETTINGS_SAFETY_MS);

    try {
      const settings = await settingsService.getPublic(campaignSlug);
      const start = parseChallengeTime(settings.challengeStartTime);
      const end = parseChallengeTime(settings.challengeEndTime);
      const at = new Date();

      setStartTime(start);
      setEndTime(end);
      setNow(at);
      setStatus(resolveChallengeWindowStatus(start, end, at));
    } catch {
      setStatus("error");
    } finally {
      clearTimeout(safetyTimer);
    }
  }, [campaignSlug]);

  useEffect(() => {
    void refresh();

    const tick = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void refresh();
    };

    const poll = setInterval(tick, SETTINGS_POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  useEffect(() => {
    if (status === "loading" || status === "error") return;

    const clock = setInterval(() => {
      setNow(new Date());
    }, 5000);

    return () => clearInterval(clock);
  }, [status]);

  useEffect(() => {
    if (status === "loading" || status === "error") return;
    setStatus(resolveChallengeWindowStatus(startTime, endTime, now));
  }, [startTime, endTime, now, status]);

  return {
    status,
    startTime,
    endTime,
    now,
    isOpen: status === "open",
    refresh,
  };
}
