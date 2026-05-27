"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError } from "@/lib/apiClient";
import { CampaignRequiredError, requireCampaignSlug } from "@/lib/campaign";
import {
  parseChallengeStartTimeFromErrorData,
  statusFromApiErrorCode,
  type ChallengeWindowStatus,
} from "../domain/challengeWindow";
import ChallengeStatusScreen from "./ChallengeStatusScreen";

const PROBE_SAFETY_MS = 10_000;

type ChallengeWindowContextValue = {
  reportChallengeApiError: (error: unknown) => boolean;
  reportChallengeReady: () => void;
  reportChallengeProbeFailed: () => void;
};

const ChallengeWindowContext = createContext<ChallengeWindowContextValue>({
  reportChallengeApiError: () => false,
  reportChallengeReady: () => {},
  reportChallengeProbeFailed: () => {},
});

export function useChallengeApiError() {
  return useContext(ChallengeWindowContext).reportChallengeApiError;
}

function useChallengeProbeCallbacks() {
  return useContext(ChallengeWindowContext);
}

export function useChallengeProbe() {
  return useChallengeProbeCallbacks();
}

type ChallengeGateProps = {
  campaignSlug?: string;
  children: ReactNode;
  /** Skip the gate loading splash (e.g. while continuing to spin after quiz submit). */
  skipLoadingSplash?: boolean;
  loadingFallback?: ReactNode;
};

export default function ChallengeGate({
  campaignSlug,
  children,
  skipLoadingSplash = false,
  loadingFallback = null,
}: ChallengeGateProps) {
  const [status, setStatus] = useState<ChallengeWindowStatus>("loading");
  const [startTime, setStartTime] = useState<Date | null>(null);

  useEffect(() => {
    try {
      requireCampaignSlug(campaignSlug);
    } catch (err) {
      if (err instanceof CampaignRequiredError) {
        setStatus("campaign_required");
      } else {
        setStatus("error");
      }
    }
  }, [campaignSlug]);

  const reportChallengeApiError = useCallback((error: unknown) => {
    if (error instanceof CampaignRequiredError) {
      setStatus("campaign_required");
      return true;
    }
    if (!(error instanceof ApiError)) return false;
    const next = statusFromApiErrorCode(error.code);
    if (!next) return false;
    setStatus(next);
    if (next === "not_started") {
      const start = parseChallengeStartTimeFromErrorData(error.data);
      if (start) setStartTime(start);
    }
    return true;
  }, []);

  const reportChallengeReady = useCallback(() => {
    setStatus("open");
  }, []);

  const reportChallengeProbeFailed = useCallback(() => {
    setStatus((current) => (current === "loading" ? "error" : current));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStatus((current) => (current === "loading" ? "error" : current));
    }, PROBE_SAFETY_MS);
    return () => clearTimeout(timer);
  }, []);

  const contextValue = useMemo(
    () => ({ reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed }),
    [reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed]
  );

  if (status !== "loading" && status !== "open") {
    return <ChallengeStatusScreen status={status} startTime={startTime} campaignSlug={campaignSlug} />;
  }

  return (
    <ChallengeWindowContext.Provider value={contextValue}>
      <div className={status === "loading" ? "hidden" : undefined} aria-hidden={status === "loading"}>
        {children}
      </div>
      {status === "loading" &&
        (skipLoadingSplash
          ? loadingFallback
          : <ChallengeStatusScreen status="loading" campaignSlug={campaignSlug} />)}
    </ChallengeWindowContext.Provider>
  );
}
