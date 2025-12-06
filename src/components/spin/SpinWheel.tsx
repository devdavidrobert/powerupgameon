"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { prizeService } from "@/services/prizeService";
import { submissionService } from "@/services/submissionService";
import { db } from "@/lib/firebase"; 
import { collection, getDocs, query } from "firebase/firestore";
import ConfettiEffect from "@/components/shared/ConfettiEffect";
import type { Prize } from "@/types/prize";

// --- Configuration ---
// Steam Energy Theme: Deep Navy, Energizing Gold, and Clean White
const SEGMENT_COLORS = ["#002060", "#F59E0B", "#FFFFFF"]; 
const SPIN_DURATION_MS = 5000;
const ROTATION_LOOPS = 5; 
const REAL_PRIZE_LIMIT = 5; 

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

  // Load Prizes
  useEffect(() => {
    const unsub = prizeService.subscribe((data) => {
      // Sort prizes by order
      const sorted = data.sort((a, b) => a.order - b.order);
      setPrizes(sorted);
      setLoading(false);
    });
    return unsub;
  }, []);

  // --- Inventory Check ---
  const getPrizeCounts = async () => {
    const q = query(collection(db, "submissions"));
    const snapshot = await getDocs(q);
    
    const counts: Record<string, number> = {};
    snapshot.forEach((doc) => {
      const data = doc.data();
      const pName = data.prize;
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
      // 1. Prevent Double Spin
      await submissionService.create({
        fullName: name.toUpperCase(),
        normalizedName: name.trim().toLowerCase().replace(/\s+/g, " "),
        score,
        total,
        percentage,
        prize: "pending",
      });

      // 2. Check Inventory & Select Winner
      const currentCounts = await getPrizeCounts();
      
      const validIndices = prizes.map((p, index) => {
        if (!p.isRealPrize) return index; 
        const count = currentCounts[p.name] || 0;
        if (count < REAL_PRIZE_LIMIT) return index; 
        return -1;
      }).filter(i => i !== -1);

      const safePool = validIndices.length > 0 ? validIndices : prizes.map((_, i) => i);
      const winningIndex = safePool[Math.floor(Math.random() * safePool.length)];
      const wonItem = prizes[winningIndex];

      // 3. Calculate Rotation
      const segmentCount = prizes.length;
      const segmentAngle = 360 / segmentCount;
      const variance = (Math.random() - 0.5) * (segmentAngle * 0.8); 
      
      // Calculate angle to rotate to the center of the winning slice
      const winningAngle = (winningIndex * segmentAngle) + (segmentAngle / 2);
      const loops = 360 * ROTATION_LOOPS;
      const finalRotation = loops - winningAngle + variance;

      setRotation(finalRotation);

      // 4. Animation End & Reveal
      setTimeout(async () => {
        try {
          await submissionService.updatePrize(sessionId, wonItem.name);
          setWonPrizeObj(wonItem);
          setPrize(wonItem.name); 

          if (wonItem.isRealPrize) {
            ConfettiEffect.trigger();
          }
        } catch (e: any) {
          setError("Prize saved, but connection flickered. Please screenshot.");
        } finally {
          setIsSpinning(false);
        }
      }, SPIN_DURATION_MS + 500);

    } catch (e: any) {
      console.error(e);
      setError("Spin failed to start. Please check your connection.");
      setIsSpinning(false);
    }
  };

  // --- Gradient Background for Wheel ---
  const wheelGradient = useMemo(() => {
    if (!prizes.length) return "#333 0% 100%";
    return prizes
      .map((_, i) => {
        const p = 100 / prizes.length;
        // Cycle through the 3 colors
        return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${i * p}% ${(i + 1) * p}%`;
      })
      .join(", ");
  }, [prizes]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 font-sans">
      
      {/* --- HEADER --- */}
      <div className="text-center mb-10 space-y-2">
        <h1 className="text-2xl md:text-3xl font-black text-slate-800 uppercase tracking-tight">
          Good Luck, {name}!
        </h1>
        <div className="inline-block bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm text-sm font-bold text-slate-500">
          Score: <span className="text-blue-900">{score}/{total}</span> ({percentage}%)
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm font-bold">
          {error}
        </div>
      )}

      {/* --- WHEEL CONTAINER --- */}
      <div className="relative w-[320px] h-[320px] md:w-[450px] md:h-[450px]">
        
        {/* Pointer (Static at Top) */}
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
             <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[30px] border-t-red-600 drop-shadow-md"></div>
        </div>

        {/* The Rotating Wheel */}
        <div className="w-full h-full rounded-full border-8 border-slate-800 shadow-2xl relative bg-white overflow-hidden">
          <div
            className="w-full h-full relative"
            style={{
              background: `conic-gradient(${wheelGradient})`,
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning 
                ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)` 
                : "none",
            }}
          >
            {prizes.map((p, i) => {
              const sliceAngle = 360 / prizes.length;
              const rotateAngle = (i * sliceAngle) + (sliceAngle / 2);
              
              const colorIndex = i % SEGMENT_COLORS.length;
              const currentColor = SEGMENT_COLORS[colorIndex];
              
              // Light Background Detection: Gold (#F59E0B) or White (#FFFFFF)
              const isLightBackground = currentColor === "#F59E0B" || currentColor === "#FFFFFF";
              const textColor = isLightBackground ? "text-slate-900" : "text-white";
              
              // Special detection for the Emoji prize "🥲"
              const isEmoji = p.name === "🥲";
              
              return (
                <div
                  key={i}
                  className="absolute inset-0 flex justify-center"
                  style={{ 
                    transform: `rotate(${rotateAngle}deg)`,
                    transformOrigin: "center center", 
                  }}
                >
                  {/* Text Container - Sits at top center (Radius) */}
                  <div className="h-[50%] pt-8 flex justify-center pb-2">
                    <span 
                        className={`
                            font-black uppercase tracking-wider whitespace-nowrap ${textColor}
                            ${isEmoji ? "text-3xl md:text-4xl leading-none" : "text-xs md:text-sm"}
                        `}
                        style={{ 
                            writingMode: 'vertical-rl', 
                            textOrientation: isEmoji ? 'upright' : 'mixed', 
                            textShadow: (isLightBackground || isEmoji) ? 'none' : '0 1px 2px rgba(0,0,0,0.5)',
                        }}
                    >
                        {p.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Cap */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg z-10 border-4 border-slate-100 flex items-center justify-center">
             <span className="text-[10px] font-black text-slate-300">STEAM</span>
          </div>
        </div>
      </div>

      {/* --- SPIN BUTTON --- */}
      <button
        onClick={spin}
        disabled={isSpinning || !!prize}
        className={`
          mt-12 px-12 py-4 rounded-full font-bold text-lg uppercase tracking-widest text-white shadow-xl transition-all
          ${isSpinning || prize 
            ? "bg-slate-400 cursor-not-allowed transform-none" 
            : "bg-blue-900 hover:bg-blue-800 hover:-translate-y-1 hover:shadow-blue-900/30"
          }
        `}
      >
        {isSpinning ? "Spinning..." : prize ? "Prize Claimed" : "Spin to Win"}
      </button>

      {/* --- RESULT MODAL --- */}
      {prize && wonPrizeObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl animate-fade-in">
            
            <div className="text-6xl mb-4">
               {wonPrizeObj.isRealPrize ? "🎉" : "😢"}
            </div>

            <h2 className="text-2xl font-black text-slate-900 uppercase mb-2">
              {wonPrizeObj.isRealPrize ? "Congratulations!" : "So Close!"}
            </h2>
            
            <div className="my-6 py-4 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">You Landed On</p>
                <p className="text-3xl font-black text-blue-900 uppercase">{wonPrizeObj.name}</p>
            </div>

            <p className="text-sm text-slate-600 mb-8 font-medium leading-relaxed">
               {wonPrizeObj.isRealPrize 
                 ? "Please screenshot this screen immediately and show it to our team to claim your prize!" 
                 : "Thank you for your participation. Happy Holidays!"}
            </p>

            <button 
              onClick={() => window.location.href = "/"}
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