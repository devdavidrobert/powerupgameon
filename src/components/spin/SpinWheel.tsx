"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useChallengeProbe } from "@/features/challenge/presentation/ChallengeGate";
import { ApiError } from "@/lib/apiClient";
import { prizeService } from "@/services/prizeService";
import { submissionService, type SpinResponseData } from "@/services/submissionService";
import ConfettiEffect from "@/components/shared/ConfettiEffect";
import type { Prize } from "@/types/prize";

const SEGMENT_COLORS = ["#002060", "#F59E0B", "#FFFFFF"];
const ROTATION_LOOPS = 5;
const DEFAULT_SPIN_MS = 5000;

const SPIN_TOKEN_KEY = "steam_spin_token";
const SPIN_DISPLAY_KEY = "steam_spin_display";

export default function SpinWheel() {
  const { reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed } =
    useChallengeProbe();
  const [name, setName] = useState("Challenger");
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(10);

  useEffect(() => {
    const raw = sessionStorage.getItem(SPIN_DISPLAY_KEY);
    if (!raw) return;
    try {
      const j = JSON.parse(raw) as { name?: string; score?: number; total?: number };
      if (j.name) setName(j.name);
      if (typeof j.score === "number") setScore(j.score);
      if (typeof j.total === "number") setTotal(j.total);
    } catch {
      /* ignore */
    }
  }, []);

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [transitionMs, setTransitionMs] = useState(DEFAULT_SPIN_MS);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [wonPrizeObj, setWonPrizeObj] = useState<Prize | null>(null);
  const [spinCompleted, setSpinCompleted] = useState(false);

  const showSpinResult = useCallback(
    (result: SpinResponseData, sorted: Prize[]) => {
      const won = result.prize;
      const duration = result.animationDuration || DEFAULT_SPIN_MS;
      setTransitionMs(duration);

      let idx = sorted.findIndex((p) => p.name === won.name);
      if (idx < 0) {
        idx = sorted.findIndex((p) => p.order === won.order);
      }
      if (idx < 0) idx = 0;

      const segmentCount = sorted.length || 1;
      const segmentAngle = 360 / segmentCount;
      const variance = (Math.random() - 0.5) * (segmentAngle * 0.8);
      const winningAngle = idx * segmentAngle + segmentAngle / 2;
      const loops = 360 * ROTATION_LOOPS;
      const finalRotation = loops - winningAngle + variance;

      setRotation(finalRotation);

      setTimeout(() => {
        const wonItem =
          sorted[idx] ||
          ({
            name: won.name,
            order: won.order,
            isRealPrize: won.isRealPrize,
          } as Prize);
        setWonPrizeObj(wonItem);
        setPrize(won.name);
        setSpinCompleted(true);
        if (won.isRealPrize) {
          ConfettiEffect.trigger();
        }
        sessionStorage.removeItem(SPIN_TOKEN_KEY);
        sessionStorage.removeItem(SPIN_DISPLAY_KEY);
        setIsSpinning(false);
      }, duration + 500);
    },
    []
  );

  useEffect(() => {
    const unsub = prizeService.subscribe(
      (data) => {
        const sorted = data.sort((a, b) => a.order - b.order);
        setPrizes(sorted);
        setLoading(false);
        reportChallengeReady();
      },
      (err) => {
        if (!reportChallengeApiError(err)) {
          reportChallengeProbeFailed();
        }
        setLoading(false);
      }
    );
    return unsub;
  }, [reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed]);

  const spin = async () => {
    const spinToken =
      typeof window !== "undefined" ? sessionStorage.getItem(SPIN_TOKEN_KEY) || "" : "";

    if (isSpinning || spinCompleted || !spinToken) {
      if (!spinToken) setError("Session expired. Please start again from the quiz.");
      return;
    }

    setIsSpinning(true);
    setError("");

    try {
      const result = await submissionService.spin(spinToken);
      const sorted = [...prizes].sort((a, b) => a.order - b.order);
      showSpinResult(result, sorted);
    } catch (err) {
      if (!reportChallengeApiError(err)) {
        const message =
          err instanceof ApiError ? err.message : "Spin failed. Please check your connection and try again.";
        setError(message);
      }
      setIsSpinning(false);
    }
  };

  const wheelGradient = useMemo(() => {
    if (!prizes.length) return "#333 0% 100%";
    return prizes
      .map((_, i) => {
        const p = 100 / prizes.length;
        return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${i * p}% ${(i + 1) * p}%`;
      })
      .join(", ");
  }, [prizes]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="text-center mb-10 space-y-2">
        <h1 className="text-2xl md:text-3xl font-black text-slate-800 uppercase tracking-tight">
          Good Luck, {name}!
        </h1>
        <div className="inline-block bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm text-sm font-bold text-slate-500">
          Score:{" "}
          <span className="text-blue-900">
            {score}/{total}
          </span>{" "}
          ({percentage}%)
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm font-bold">
          {error}
        </div>
      )}

      <div className="relative w-[320px] h-[320px] md:w-[450px] md:h-[450px]">
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
          <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[30px] border-t-red-600 drop-shadow-md" />
        </div>

        <div className="w-full h-full rounded-full border-8 border-slate-800 shadow-2xl relative bg-white overflow-hidden">
          <div
            className="w-full h-full relative"
            style={{
              background: `conic-gradient(${wheelGradient})`,
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning
                ? `transform ${transitionMs}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
                : "none",
            }}
          >
            {prizes.map((p, i) => {
              const sliceAngle = 360 / prizes.length;
              const rotateAngle = i * sliceAngle + sliceAngle / 2;
              const colorIndex = i % SEGMENT_COLORS.length;
              const currentColor = SEGMENT_COLORS[colorIndex];
              const isLightBackground = currentColor === "#F59E0B" || currentColor === "#FFFFFF";
              const textColor = isLightBackground ? "text-slate-900" : "text-white";
              const isEmoji = p.name === "So Close";

              return (
                <div
                  key={i}
                  className="absolute inset-0 flex justify-center"
                  style={{
                    transform: `rotate(${rotateAngle}deg)`,
                    transformOrigin: "center center",
                  }}
                >
                  <div className="h-[50%] pt-8 flex justify-end pb-2">
                    <span
                      className={`
                            font-black uppercase tracking-wider whitespace-nowrap ${textColor}
                            ${isEmoji ? "text-3xl md:text-4xl leading-none" : "text-sm md:text-sm"}
                        `}
                      style={{
                        writingMode: "vertical-rl",
                        textOrientation: isEmoji ? "upright" : "mixed",
                        textShadow:
                          isLightBackground || isEmoji ? "none" : "0 1px 2px rgba(0,0,0,0.5)",
                      }}
                    >
                      {p.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg z-10 border-4 border-slate-100 flex items-center justify-center">
            <span className="text-[10px] font-black text-slate-700">STEAM</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={spin}
        disabled={isSpinning || spinCompleted}
        className={`
          mt-12 px-12 py-4 rounded-full font-bold text-lg uppercase tracking-widest text-white shadow-xl transition-all
          ${
            isSpinning || spinCompleted
              ? "bg-slate-400 cursor-not-allowed transform-none"
              : "bg-blue-900 hover:bg-blue-800 hover:-translate-y-1 hover:shadow-blue-900/30"
          }
        `}
      >
        {isSpinning ? "Spinning..." : spinCompleted ? "Prize Claimed" : "Spin to Win"}
      </button>

      {prize && wonPrizeObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl animate-fade-in">
            <h2 className="text-2xl font-black text-slate-900 uppercase mb-2">
              {wonPrizeObj.isRealPrize ? "Congratulations!" : "So Close!"}
            </h2>

            <div className="my-6 py-4 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                You Landed On
              </p>
              <p className="text-3xl font-black text-blue-900 uppercase">{wonPrizeObj.name}</p>
            </div>

            <p className="text-sm text-slate-600 mb-8 font-medium leading-relaxed">
              {wonPrizeObj.isRealPrize
                ? "Please screenshot this screen immediately and show it to our team to claim your prize!"
                : "Thank you for your participation. Happy Holidays!"}
            </p>

            <button
              type="button"
              onClick={() => {
                window.location.href = "/";
              }}
              className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-slate-800 transition-colors"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
