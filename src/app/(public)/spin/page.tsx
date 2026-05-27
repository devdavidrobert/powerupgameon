"use client";

import { useState } from "react";
import ChallengeGate from "@/features/challenge/presentation/ChallengeGate";
import ChallengeSubmissionProgress from "@/features/challenge/presentation/ChallengeSubmissionProgress";
import { hasPendingSpin } from "@/features/challenge/domain/challengeCompletion";
import SpinWheel from "@/features/spin/presentation/SpinWheel";

export default function SpinPage() {
  const [continuingFromSubmit] = useState(() => hasPendingSpin());

  return (
    <ChallengeGate
      skipLoadingSplash={continuingFromSubmit}
      loadingFallback={
        continuingFromSubmit ? (
          <ChallengeSubmissionProgress message="Taking you to the wheel..." />
        ) : null
      }
    >
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <SpinWheel />
      </div>
    </ChallengeGate>
  );
}
