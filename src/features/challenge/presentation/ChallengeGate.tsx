"use client";

import type { ReactNode } from "react";
import { useChallengeWindow } from "../application/useChallengeWindow";
import ChallengeStatusScreen from "./ChallengeStatusScreen";

type ChallengeGateProps = {
  campaignSlug?: string;
  children: ReactNode;
};

export default function ChallengeGate({ campaignSlug, children }: ChallengeGateProps) {
  const { status, startTime, isOpen } = useChallengeWindow(campaignSlug);

  if (!isOpen) {
    return <ChallengeStatusScreen status={status} startTime={startTime} />;
  }

  return <>{children}</>;
}
