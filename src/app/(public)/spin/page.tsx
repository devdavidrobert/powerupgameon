import SpinWheel from "@/components/spin/SpinWheel";
import { Suspense } from "react";

export default function SpinPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-2xl font-bold">Loading...</div>}>
        <SpinWheel />
      </Suspense>
    </div>
  );
}