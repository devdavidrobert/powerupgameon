// src/app/spin/page.tsx
"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  addDoc,
  collection,
  serverTimestamp,
  doc,
  updateDoc,
  getDocs,
  query,
  orderBy,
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

  // FETCH PRIZES FROM FIREBASE
  useEffect(() => {
    const fetchPrizes = async () => {
      try {
        const q = query(collection(db, "prizes"), orderBy("order"));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const fetchedPrizes = snapshot.docs.map((doc) => doc.data().name);
          setPrizes(fetchedPrizes);
        } else {
          // Fallback if no prizes are in the database yet
          setPrizes(["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]);
        }
      } catch (err) {
        console.error("Error fetching prizes:", err);
        // Fallback on error
        setPrizes(["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]);
      } finally {
        setLoadingPrizes(false);
      }
    };
    fetchPrizes();
  }, []);

  const triggerWinEffect = () => {
    const duration = 4000;
    const end = Date.now() + duration;
    (function frame() {
      confetti({ particleCount: 7, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#002060', '#F59E0B'] });
      confetti({ particleCount: 7, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#002060', '#F59E0B'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const spin = async () => {
    if (isSpinning || prize || !token) {
      setError("Invalid session.");
      return;
    }

    setIsSpinning(true);
    setError("");

    try {
      // STEP 1: Save submission FIRST (this is the source of truth)
      const submissionRef = await addDoc(collection(db, "submissions"), {
        fullName: name.toUpperCase(),
        score,
        total,
        percentage,
        prize: null, // Prize is determined AFTER the visual spin completes
        sessionToken: token,
        answers: answers.map((a) => ({ selected: a })),
        submittedAt: serverTimestamp(),
        userAgent: navigator.userAgent,
        status: "spinning",
      });

      // STEP 2: Now safe to animate
      const spins = 6 + Math.random() * 2;
      const randomDegrees = Math.random() * 360;
      const finalRotation = rotation + spins * 360 + randomDegrees;
      setRotation(finalRotation);

      // STEP 3: After animation, determine prize and update document
      setTimeout(async () => {
        const segmentCount = prizes.length || 4;
        const segmentAngle = 360 / segmentCount;
        
        // Calculate which segment the pointer landed on
        // Note: The pointer is typically at the top (0 degrees or 270 depending on CSS).
        // If the wheel rotates clockwise, we calculate the remaining modulus.
        const actualDeg = finalRotation % 360;
        
        // CSS rotation correction: pointer is at top center
        // If 0 deg is top, we just calculate normally. 
        // Adjusting logic based on standard pointer-at-top wheel math:
        const pointerDeg = (360 - actualDeg) % 360; 
        
        // Find index. The prizes map starts at 0 deg and goes clockwise.
        // We need to account for the segment offset if the prize text is centered in the slice.
        // Simplified logic:
        const segmentIndex = Math.floor(pointerDeg / segmentAngle);
        
        // Ensure index is within bounds (handle edge case of 360/0)
        const winningIndex = segmentIndex % segmentCount;
        
        const won = prizes[winningIndex] || "Nothing";

        try {
          await updateDoc(doc(db, "submissions", submissionRef.id), {
            prize: won,
            status: "completed",
          });
        } catch (err) {
          console.error("Failed to update prize:", err);
        }

        setPrize(won);
        setIsSpinning(false);

        if (won !== "Nothing") {
          triggerWinEffect();
        }
      }, 4500);

    } catch (err: any) {
      setIsSpinning(false);
      console.error("Submission failed:", err);

      if (err.code === "permission-denied" || err.message?.includes("already exists")) {
        setError("You have already claimed your prize!");
      } else {
        setError("Network error. Please refresh and try again.");
      }
    }
  };

  const gradientString = prizes.length > 0
    ? prizes.map((_, i) => {
        const segmentAngle = 100 / prizes.length;
        const start = i * segmentAngle;
        const end = (i + 1) * segmentAngle;
        return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${start}% ${end}%`;
      }).join(", ")
    : "gray 0% 100%";

  if (loadingPrizes) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-900 mx-auto"></div>
          <p className="mt-4 text-slate-500 font-bold uppercase tracking-widest">Loading Wheel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-start w-full max-w-6xl mx-auto px-4 py-12 min-h-screen bg-slate-50">
      <div className="text-center mb-12">
        <img src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" alt="Steam" className="h-20 object-contain mx-auto mb-6" />
        <div className="flex items-center justify-center gap-8 text-sm font-bold text-slate-600">
          <div className="text-center">
            <span className="block text-[10px] uppercase text-slate-400 tracking-widest">Player</span>
            <span className="text-slate-900">{name}</span>
          </div>
          <div className="w-px h-10 bg-slate-300"></div>
          <div className="text-center">
            <span className="block text-[10px] uppercase text-slate-400 tracking-widest">Score</span>
            <span className="text-blue-900 text-xl">{percentage}%</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-8 py-4 rounded-lg mb-8 max-w-md text-center font-bold">
          {error}
        </div>
      )}

      <div className="flex flex-col lg:flex-row items-center justify-center gap-16 w-full flex-1">
        <div className="relative w-80 h-80 md:w-96 md:h-96">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-6 z-50">
            <div className="w-12 h-16 bg-gradient-to-b from-red-600 to-red-700 rounded-t-lg shadow-2xl flex items-end justify-center pb-2">
              <div className="w-0 h-0 border-l-8 border-r-8 border-t-16 border-l-transparent border-r-transparent border-t-white"></div>
            </div>
          </div>

          <div
            className="w-full h-full rounded-full overflow-hidden border-8 border-white shadow-2xl"
            style={{
              background: `conic-gradient(${gradientString})`,
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? "transform 4.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)" : "none",
            }}
          >
            {prizes.map((_, i) => (
              <div
                key={i}
                className="absolute top-0 left-1/2 w-px h-1/2 bg-white/50 origin-bottom -translate-x-1/2"
                style={{ transform: `rotate(${i * (360 / prizes.length)}deg)` }}
              />
            ))}
            {prizes.map((p, i) => {
              const angle = i * (360 / prizes.length) + (180 / prizes.length);
              return (
                <div
                  key={i}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{
                    transform: `rotate(${angle}deg) translateY(-120px) rotate(90deg)`,
                  }}
                >
                  <span className="font-black text-xs uppercase text-white drop-shadow-lg tracking-wider text-center w-32 break-words">
                    {p}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-white rounded-full shadow-2xl border-8 border-slate-100 z-40 flex items-center justify-center">
            <div className="w-12 h-12 bg-slate-900 rounded-full"></div>
          </div>
        </div>

        <div className="text-center max-w-xs">
          {!prize ? (
            <button
              onClick={spin}
              disabled={isSpinning || !!error}
              className={`
                w-full py-6 px-12 bg-gradient-to-r from-blue-900 to-blue-800 text-white text-xl font-black uppercase tracking-widest rounded-lg shadow-2xl
                ${isSpinning || error ? "opacity-60 cursor-not-allowed" : "hover:shadow-3xl hover:scale-105 active:scale-95"}
                transition-all duration-300
              `}
            >
              {isSpinning ? "SPINNING..." : "SPIN TO WIN"}
            </button>
          ) : (
            <div className="bg-white p-10 rounded-2xl shadow-3xl border-4 border-green-500">
              <h2 className="text-5xl font-black text-slate-900 mb-4">{prize}</h2>
              <p className="text-sm text-slate-600 uppercase tracking-widest font-bold">
                {prize === "Nothing" ? "Better Luck Next Time!" : "Screenshot to Claim!"}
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-2xl font-bold text-slate-600">Loading...</div>}>
        <SpinWheel />
      </Suspense>
    </div>
  );
}