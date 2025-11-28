// src/app/spin/page.tsx
"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
  getDocs as getDocsFirestore,
} from "firebase/firestore";
import { db } from "@/infrastructure/firebase/firebase";
import confetti from "canvas-confetti";

const SEGMENT_COLORS = ["#002060", "#F59E0B", "#F8FAFC", "#334155"];

function SpinWheel() {
  const params = useSearchParams();
  const name = params.get("name") || "Player";
  const score = Number(params.get("score") || 0);
  const total = Number(params.get("total") || 10);
  const token = params.get("token") || "";
  const answersStr = params.get("answers") || "";
  const answers = answersStr ? answersStr.split(",").map(Number) : [];

  const [prizes, setPrizes] = useState<string[]>([]);
  const [loadingPrizes, setLoadingPrizes] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [error, setError] = useState("");

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  useEffect(() => {
    const fetchPrizes = async () => {
      try {
        const q = query(collection(db, "prizes"), orderBy("order"));
        const snapshot = await getDocsFirestore(q);
        const fetched = snapshot.empty
          ? ["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]
          : snapshot.docs.map((doc) => doc.data().name as string);
        setPrizes(fetched);
      } catch (err) {
        setPrizes(["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]);
      } finally {
        setLoadingPrizes(false);
      }
    };
    fetchPrizes();
  }, []);

  const triggerWinEffect = () => {
    const duration = 3000;
    const end = Date.now() + duration;
    (function frame() {
      confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#002060', '#F59E0B'] });
      confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#FFFFFF', '#002060'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const spin = async () => {
    if (isSpinning || prize || !token) {
      setError("Invalid session or already played.");
      return;
    }

    setIsSpinning(true);
    setError("");

    try {
      // CRITICAL: Check using sessionToken only
      const q = query(
        collection(db, "submissions"),
        where("sessionToken", "==", token)
      );
      const snap = await getDocs(q);

      if (!snap.empty) {
        setError("You have already claimed your prize!");
        setIsSpinning(false);
        return;
      }

      const spins = 5;
      const randomDegrees = Math.random() * 360;
      const finalRotation = rotation + spins * 360 + randomDegrees;
      setRotation(finalRotation);

      setTimeout(() => {
        const segmentCount = prizes.length;
        const segmentAngle = 360 / segmentCount;
        const actualDeg = finalRotation % 360;
        const offset = segmentAngle / 2;
        const pointerDeg = (360 - actualDeg + offset) % 360;
        const segmentIndex = Math.floor(pointerDeg / segmentAngle) % segmentCount;
        const won = prizes[segmentIndex];

        setPrize(won);
        setIsSpinning(false);

        if (won !== "Nothing") triggerWinEffect();

        addDoc(collection(db, "submissions"), {
          fullName: name.toUpperCase(),
          score,
          total,
          percentage,
          prize: won,
          sessionToken: token,
          answers: answers.map((a) => ({ selected: a })),
          submittedAt: serverTimestamp(),
          userAgent: navigator.userAgent,
        }).catch(console.error);
      }, 4000);
    } catch (err) {
      setError("Verification failed. Try again.");
      setIsSpinning(false);
    }
  };

  const gradientString = prizes
    .map((_, i) => {
      const segmentAngle = 100 / prizes.length;
      const start = i * segmentAngle;
      const end = (i + 1) * segmentAngle;
      return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${start}% ${end}%`;
    })
    .join(", ");

  if (loadingPrizes) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-900"></div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Loading...</p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-start w-full max-w-6xl mx-auto px-4 py-12 min-h-screen">
      <div className="text-center mb-12">
        <img src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" alt="Steam Energy" className="h-16 md:h-20 object-contain mb-6" />
        <div className="flex items-center gap-6 text-sm font-medium text-slate-500 border-b border-slate-200 pb-4">
          <div><span className="text-[10px] uppercase text-slate-400">Player</span><br /><span className="font-bold text-slate-900">{name}</span></div>
          <div className="w-px h-8 bg-slate-200"></div>
          <div><span className="text-[10px] uppercase text-slate-400">Score</span><br /><span className="font-bold text-blue-900">{percentage}%</span></div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 px-6 py-4 rounded-lg mb-8 text-center max-w-lg">
          <span className="text-sm font-bold">{error}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row items-center justify-center gap-16 lg:gap-24 w-full flex-1">
        <div className="relative w-[340px] h-[340px] md:w-[480px] md:h-[480px] group">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-30">
            <div className="w-10 h-12 bg-slate-800 rounded-b-md flex items-center justify-center">
              <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-red-600 mt-6"></div>
            </div>
          </div>

          <div
            className="w-full h-full rounded-full border-[16px] border-white shadow-2xl overflow-hidden"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)" : "none",
            }}
          >
            <div className="absolute inset-0" style={{ background: `conic-gradient(${gradientString})` }}></div>
            {prizes.map((_, i) => (
              <div
                key={i}
                className="absolute top-0 left-1/2 w-[1px] h-1/2 bg-white/40 origin-bottom -translate-x-1/2"
                style={{ transform: `rotate(${i * (360 / prizes.length)}deg)` }}
              />
            ))}
            {prizes.map((p, i) => {
              const angle = i * (360 / prizes.length) + 180 / prizes.length;
              const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
              const isDark = ['#002060', '#334155'].includes(color);
              return (
                <div
                  key={i}
                  className="absolute top-1/2 left-1/2 w-32 md:w-40 text-center"
                  style={{
                    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-110px) rotate(90deg)`,
                  }}
                >
                  <span className={`font-bold text-[10px] md:text-xs uppercase ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {p}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 md:w-24 md:h-24 bg-white rounded-full shadow-inner border-[8px] border-slate-50 z-30 flex items-center justify-center">
            <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="text-center max-w-sm w-full">
          {!prize ? (
            <button
              onClick={spin}
              disabled={isSpinning || !!error}
              className={`w-full py-5 px-10 bg-blue-900 text-white text-lg font-bold uppercase tracking-[0.2em] rounded-sm shadow-xl hover:bg-blue-800 transition-all ${isSpinning || error ? 'opacity-60 cursor-not-allowed' : 'hover:-translate-y-1'}`}
            >
              {isSpinning ? "Spinning..." : "Spin to Win"}
            </button>
          ) : (
            <div className="bg-white p-10 shadow-2xl border border-slate-100 text-center">
              <p className="text-slate-400 uppercase text-xs font-bold mb-4">Your Prize</p>
              <h2 className="text-4xl font-black text-slate-900 mb-6">{prize}</h2>
              <p className="text-xs text-slate-500 uppercase tracking-widest">
                {prize === "Nothing" ? "Better luck next time!" : "Screenshot to claim!"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none"></div>
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-slate-400 font-bold uppercase">Loading...</div>}>
        <SpinWheel />
      </Suspense>
    </div>
  );
}