"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/apiClient";
import { useChallengeWindow } from "../application/useChallengeWindow";
import {
  statusFromApiErrorCode,
  type ChallengeWindowStatus,
} from "../domain/challengeWindow";
import ChallengeStatusScreen from "./ChallengeStatusScreen";

type ChallengeWindowContextValue = {
  reportChallengeApiError: (error: unknown) => boolean;
};

const ChallengeWindowContext = createContext<ChallengeWindowContextValue>({
  reportChallengeApiError: () => false,
});

export function useChallengeApiError() {
  return useContext(ChallengeWindowContext).reportChallengeApiError;
}

type ChallengeGateProps = {
  campaignSlug?: string;
  children: ReactNode;
};

export default function ChallengeGate({ campaignSlug, children }: ChallengeGateProps) {
  const window = useChallengeWindow(campaignSlug);
  const [apiStatus, setApiStatus] = useState<ChallengeWindowStatus | null>(null);

  const reportChallengeApiError = useCallback((error: unknown) => {
    if (!(error instanceof ApiError)) return false;
    const next = statusFromApiErrorCode(error.code);
    if (!next) return false;
    setApiStatus(next);
    return true;
  }, []);

  const status = apiStatus ?? window.status;
  const isOpen = status === "open";

  const contextValue = useMemo(
    () => ({ reportChallengeApiError }),
    [reportChallengeApiError]
  );

  if (!isOpen) {
    return <ChallengeStatusScreen status={status} startTime={window.startTime} />;
  }

  return (
    <ChallengeWindowContext.Provider value={contextValue}>
      {children}
    </ChallengeWindowContext.Provider>
  );
}
