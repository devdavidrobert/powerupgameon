// src/components/spin/SpinWheel.tsx
"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { prizeService } from "@/services/prizeService"; // Direct service to get full objects
import { submissionService } from "@/services/submissionService";
import { db } from "@/lib/firebase"; 
import { collection, getDocs, query, where } from "firebase/firestore";
import ConfettiEffect from "@/components/shared/ConfettiEffect";
import type { Prize } from "@/types/prize";

// --- Configuration ---
const SEGMENT_COLORS = ["#002060", "#F59E0B", "#DC2626", "#334155"]; // Steam Blue, Gold, Red, Slate
const SPIN_DURATION_MS = 5000;
const ROTATION_LOOPS = 5; 
const PRIZE_LIMIT = 5; // Max 5 winners per real prize

export default function SpinWheel() {
  const params = useSearchParams();
  const name = params.get("name") || "Challenger";
  const score = Number(params.get("score") || 0);
  const total = Number(params.get("total") || 10);
  const sessionId = params.get("sessionId") || "";
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  // State
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [wonPrizeObj, setWonPrizeObj] = useState<Prize | null>(null);

  // Load Prizes directly to get the isRealPrize flag
  useEffect(() => {
    const unsub = prizeService.subscribe((data) => {
      // Sort by order and ensure we have data
      const sorted = data.sort((a, b) => a.order - b.order);
      setPrizes(sorted);
      setLoading(false);
    });
    return unsub;
  }, []);

  // --- Logic: Check Inventory ---
  const getPrizeCounts = async () => {
    // Fetch all submissions to count winners
    // (In a high-scale app, you'd want a dedicated 'counters' document)
    const q = query(collection(db, "submissions"));
    const snapshot = await getDocs(q);
    
    const counts: Record<string, number> = {};
    snapshot.forEach((doc) => {
      const pName = doc.data().prize;
      if (pName && pName !== "pending") {
        counts[pName] = (counts[pName] || 0) + 1;
      }
    });
    return counts;
  };

  const spin = async () => {
    if (isSpinning || prize || !sessionId) {
      if (!sessionId) setError("Session expired. Please start again.");
      return;
    }

    setIsSpinning(true);
    setError("");

    try {
      // 1. Create optimistic submission to prevent double-spin
      await submissionService.create({
        fullName: name.toUpperCase(),
        normalizedName: name.trim().toLowerCase().replace(/\s+/g, " "),
        score,
        total,
        percentage,
        prize: "pending",
      });

      // 2. Determine Valid Winners based on Inventory
      const currentCounts = await getPrizeCounts();
      
      // Filter indices that are "safe" to win
      const validIndices = prizes.map((p, index) => {
        // Consolation prizes are always valid
        if (!p.isRealPrize) return index;
        
        // Real prizes check limit
        const count = currentCounts[p.name] || 0;
        if (count < PRIZE_LIMIT) return index;

        // If limit reached, this index is invalid
        return -1;
      }).filter(i => i !== -1);

      // If somehow no indices are valid (shouldn't happen if consolations exist), fallback to random
      const pool = validIndices.length > 0 ? validIndices : prizes.map((_, i) => i);
      
      // Select Winner
      const winningIndex = pool[Math.floor(Math.random() * pool.length)];
      const wonItem = prizes[winningIndex];
      const wonPrizeName = wonItem.name;

      // 3. Calculate Geometry for Animation
      const segmentCount = prizes.length;
      const segmentAngle = 360 / segmentCount;
      
      // Add randomness within the segment so it doesn't always land dead center
      const variance = (Math.random() - 0.5) * (segmentAngle * 0.8); 
      
      // Calculate rotation: We want the winning index at the TOP (270deg or -90deg)
      // Standard CSS rotation starts at 3 o'clock (0deg).
      // Logic: Target Angle = - (Index * SegmentAngle) - (Half Segment)
      const landingAngle = -(winningIndex * segmentAngle) - (segmentAngle / 2);
      
      // Add multiple full spins
      const totalRotation = 360 * ROTATION_LOOPS + landingAngle + variance + 90; // +90 adjusts for top-center pointer

      setRotation(totalRotation);

      // 4. Wait for Animation & Save
      setTimeout(async () => {
        try {
          await submissionService.updatePrize(sessionId, wonPrizeName);
          setPrize(wonPrizeName);
          setWonPrizeObj(wonItem);

          if (wonItem.isRealPrize) {
            ConfettiEffect.trigger();
          }
        } catch (e: any) {
          setError("Failed to save prize. Take a screenshot and contact support.");
        } finally {
          setIsSpinning(false);
        }
      }, SPIN_DURATION_MS + 200);

    } catch (e: any) {
      console.error(e);
      setError(e.message || "Spin failed. Try again.");
      setIsSpinning(false);
    }
  };

  // --- Styles & Visuals ---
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
        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-slate-200 border-t-blue-900"></div>
          <p className="font-bold uppercase tracking-widest text-slate-500 animate-pulse">Loading Wheel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-start overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 px-4 py-8">
      
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none"></div>

      {/* Stats Header */}
      <div className="relative z-10 mb-8 flex w-full max-w-4xl flex-col items-center justify-between gap-6 rounded-3xl bg-white/80 p-6 shadow-xl backdrop-blur-md ring-1 ring-slate-900/5 md:flex-row animate-fade-in">
        <img
          src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
          alt="Steam"
          className="h-12 object-contain"
        />
        <div className="flex items-center gap-8 text-sm font-bold text-slate-600">
          <div className="text-center">
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Player</span>
            <span className="text-lg font-black text-slate-800">{name}</span>
          </div>
          <div className="hidden h-10 w-px bg-slate-200 md:block"></div>
          <div className="text-center">
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Score</span>
            <span className="text-2xl font-black text-blue-600">{percentage}%</span>
          </div>
        </div>
      </div>

      {/* Error Toast */}
      {error && (
        <div className="relative z-20 mb-6 animate-bounce rounded-lg border-l-4 border-red-500 bg-red-50 px-6 py-3 font-medium text-red-700 shadow-md">
          {error}
        </div>
      )}

      {/* --- WHEEL COMPONENT --- */}
      <div className="relative z-10 scale-90 md:scale-100 mt-4">
        
        {/* Pointer (Top Center) */}
        <div className="absolute left-1/2 top-0 z-40 -translate-x-1/2 -translate-y-6 drop-shadow-xl">
          <div className="relative h-16 w-14">
            <div className="absolute inset-0 rounded-b-xl bg-gradient-to-b from-red-600 to-red-900 ring-2 ring-white shadow-lg"></div>
            {/* Arrow Tip */}
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 border-l-[12px] border-r-[12px] border-t-[18px] border-l-transparent border-r-transparent border-t-red-900"></div>
          </div>
        </div>

        {/* Outer Bezel (Rim) */}
        <div className="relative flex h-[340px] w-[340px] items-center justify-center rounded-full bg-slate-900 shadow-2xl ring-8 ring-slate-900/10 md:h-[440px] md:w-[440px]">
          {/* Decorative Lights */}
          <div className="absolute inset-3 rounded-full border border-dashed border-white/20"></div>
          {[...Array(12)].map((_, i) => (
             <div 
               key={i}
               className="absolute h-3 w-3 rounded-full bg-yellow-300 shadow-[0_0_10px_2px_rgba(253,224,71,0.6)] animate-pulse"
               style={{
                 top: '50%',
                 left: '50%',
                 transform: `rotate(${i * 30}deg) translate(162px) rotate(-${i * 30}deg)`, // Position lights on rim
                 animationDelay: `${i * 0.1}s`
               }}
             />
          ))}

          {/* Rotating Wheel */}
          <div
            className="relative h-[300px] w-[300px] overflow-hidden rounded-full border-[6px] border-white bg-white shadow-inner md:h-[400px] md:w-[400px]"
            style={{
              background: `conic-gradient(${wheelGradient})`,
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning 
                ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.15, 0.85, 0.35, 1.05)` // Bouncy/Realistic curve
                : "none",
            }}
          >
            {/* Center Shadow */}
            <div className="absolute inset-0 rounded-full shadow-[inset_0_0_40px_rgba(0,0,0,0.3)] pointer-events-none"></div>

            {/* Segments Text */}
            {prizes.map((p, i) => {
              const sliceAngle = 360 / prizes.length;
              const rotateAngle = i * sliceAngle + sliceAngle / 2;
              
              return (
                <div
                  key={i}
                  className="absolute left-0 top-0 flex h-full w-full items-start justify-center pt-6 md:pt-10"
                  style={{ transform: `rotate(${rotateAngle}deg)` }}
                >
                  <span 
                    className="max-w-[80px] text-center text-[10px] md:text-sm font-black uppercase leading-tight tracking-wider text-white drop-shadow-md"
                    style={{ textShadow: '0 2px 0 rgba(0,0,0,0.2)' }}
                  >
                    {p.name}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Center Cap */}
          <div className="absolute left-1/2 top-1/2 z-30 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-white to-slate-200 shadow-2xl ring-4 ring-slate-100 md:h-24 md:w-24">
            <span className="text-xl font-black italic tracking-tighter text-blue-900 md:text-2xl">
              STEAM
            </span>
          </div>
        </div>
      </div>

      {/* Trigger Button */}
      <button
        onClick={spin}
        disabled={isSpinning || !!prize}
        className={`
          relative mt-12 overflow-hidden rounded-full px-16 py-6 text-xl font-black uppercase tracking-widest text-white shadow-2xl transition-all
          ${isSpinning || prize 
            ? "cursor-not-allowed bg-slate-400 opacity-80 scale-95" 
            : "bg-gradient-to-r from-blue-800 to-blue-950 hover:scale-105 hover:shadow-blue-900/40 active:scale-95 ring-4 ring-blue-900/20"
          }
        `}
      >
        <span className="relative z-10 flex items-center gap-3">
          {isSpinning && (
             <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          )}
          {isSpinning ? "Spinning..." : prize ? "Prize Claimed" : "Spin to Win"}
        </span>
      </button>

      {/* --- RESULT MODAL --- */}
      {prize && wonPrizeObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md scale-100 overflow-hidden rounded-3xl bg-white shadow-2xl animate-in zoom-in-95 duration-300">
            
            {/* Header / Icon */}
            <div className={`flex flex-col items-center justify-center p-8 pb-4 text-center bg-gradient-to-b ${
                 wonPrizeObj.isRealPrize 
                 ? "from-blue-50 to-white" 
                 : "from-amber-50 to-white"
            }`}>
               <div className={`flex h-24 w-24 items-center justify-center rounded-full text-5xl shadow-lg ring-8 mb-4 ${
                 wonPrizeObj.isRealPrize 
                 ? "bg-blue-100 text-blue-600 ring-blue-50" 
                 : "bg-amber-100 text-amber-600 ring-amber-50"
               }`}>
                 {wonPrizeObj.isRealPrize ? '🎉' : '🎁'}
               </div>
               
               <h2 className="text-3xl font-black text-slate-900 leading-none uppercase tracking-tight">
                {wonPrizeObj.isRealPrize ? "Congratulations!" : "Great Job!"}
              </h2>
            </div>

            <div className="space-y-6 px-8 py-4 text-center">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">You Landed On</p>
                <p className={`text-2xl font-black ${wonPrizeObj.isRealPrize ? "text-blue-600" : "text-slate-700"}`}>
                    {wonPrizeObj.name}
                </p>
              </div>
              
              <div className="rounded-2xl bg-slate-50 p-5 text-sm font-medium text-slate-600 leading-relaxed border border-slate-100">
                 {wonPrizeObj.isRealPrize ? (
                    <span>
                       Please <strong>screenshot this screen</strong> immediately and show it to our team to claim your prize!
                    </span>
                 ) : (
                    <span className="text-amber-700 font-bold">
                       Thank you for your participation.<br/>Happy Holidays!
                    </span>
                 )}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 bg-slate-50 p-6 border-t border-slate-100">
              <button 
                onClick={() => window.location.href = "/"}
                className="w-full rounded-xl bg-blue-900 text-white py-4 font-bold uppercase tracking-widest shadow-lg shadow-blue-900/20 hover:bg-blue-800 transition hover:-translate-y-1"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}