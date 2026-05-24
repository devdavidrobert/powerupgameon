"use client";

import ChallengeStatusScreen from "@/features/challenge/presentation/ChallengeStatusScreen";

/**
 * Root URL is not a playable entry point. Campaign links use /c/[slug].
 */
export default function RootPage() {
  return <ChallengeStatusScreen status="campaign_required" />;
}
