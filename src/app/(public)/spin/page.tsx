"use client";

import ChallengeGate from "@/features/challenge/presentation/ChallengeGate";
import SpinWheel from "@/components/spin/SpinWheel";

export default function SpinPage() {
  return (
    <ChallengeGate>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <SpinWheel />
      </div>
    </ChallengeGate>
  );
}
