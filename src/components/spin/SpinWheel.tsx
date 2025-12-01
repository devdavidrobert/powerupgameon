// src/components/spin/SpinWheel.tsx
"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePrizes } from "@/hooks/usePrizes";
import { submissionService } from "@/services/submissionService";
import ConfettiEffect from "@/components/shared/ConfettiEffect";

const SEGMENT_COLORS = ["#002060", "#F59E0B", "#F8FAFC", "#334155"];

export default function SpinWheel() {
  const params = useSearchParams();
  const name = params.get("name") || "Challenger";
  const score = Number(params.get("score") || 0);
  const total = Number(params.get("total") || 10);
  // Retrieve fingerprint from URL to use as our unique ID
  const fingerprint = params.get("fingerprint") || "";
  const answers = params.get("answers")?.split(",").map(Number) || [];

  const { prizes, loading: loadingPrizes } = usePrizes();
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [error, setError] = useState("");

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  const spin = async () => {
    // Block if already spinning, prize won, or no fingerprint
    if (isSpinning || prize) return;
    
    if (!fingerprint) {
      setError("Invalid Session. Please scan the QR code again.");
      return;
    }

    setIsSpinning(true);
    setError("");

    try {
      // 1. Pre-determine winner (Client-side random)
      const segmentCount = prizes.length || 4;
      const winningIndex = Math.floor(Math.random() * segmentCount);
      const wonPrize = prizes[winningIndex];

      // 2. Create/Verify Submission
      // This will throw an error if the user isn't registered or has already played
      // using this fingerprint as the ID.
      await submissionService.create({
        fullName: name.toUpperCase(),
        normalizedName: name.trim().toLowerCase(),
        score,
        total,
        percentage,
        prize: "pending", 
        fingerprint: fingerprint,
      });

      // 3. Calculate Visual Rotation
      const segmentAngle = 360 / segmentCount;
      const segmentCenterAngle = (winningIndex + 0.5) * segmentAngle;
      const targetBaseRotation = 360 - segmentCenterAngle;
      const extraSpins = 5 * 360; // 5 full rotations
      const currentMod = rotation % 360;
      let rotationNeeded = targetBaseRotation - currentMod;
      
      if (rotationNeeded < 0) {
        rotationNeeded += 360;
      }

      const finalRotation = rotation + extraSpins + rotationNeeded;
      setRotation(finalRotation);

      // 4. Update Prize after Animation
      setTimeout(async () => {
        // Use fingerprint (which is the Doc ID) to update the prize
        await submissionService.updatePrize(fingerprint, wonPrize);
        
        setPrize(wonPrize);
        setIsSpinning(false);

        if (wonPrize !== "Nothing") {
          ConfettiEffect.trigger();
        }
      }, 5000); // 5s matches CSS transition
    } catch (err: any) {
      console.error("Spin error:", err);
      setIsSpinning(false);
      // Show the specific error from the service (e.g., "You have already claimed a prize!")
      setError(err.message || "Unable to process spin.");
    }
  };

  const gradientString = prizes.length > 0
    ? prizes.map((_, i) => {
        const p = 100 / prizes.length;
        return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${i * p}% ${(i + 1) * p}%`;
      }).join(", ")
    : "gray 0% 100%";

  if (loadingPrizes) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-bold text-blue-900 tracking-widest uppercase">Loading Prize Wheel...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-start w-full max-w-7xl mx-auto px-4 py-8 min-h-screen">
      
      {/* Header Stats */}
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-between mb-8 md:mb-12 gap-6 p-6 bg-white/60 backdrop-blur-md rounded-2xl border border-white/60 shadow-lg relative z-20">
        <div className="flex items-center gap-4">
             <img src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" alt="Steam" className="h-10 object-contain" />
        </div>
        <div className="flex items-center gap-6 md:gap-12 text-sm font-bold text-slate-600">
          <div className="text-center md:text-left">
            <span className="block text-[10px] uppercase text-slate-400 tracking-widest">Challenger</span>
            <span className="text-slate-900 font-black text-lg">{name}</span>
          </div>
          <div className="w-px h-8 bg-slate-300 hidden md:block"></div>
          <div className="text-center md:text-left">
            <span className="block text-[10px] uppercase text-slate-400 tracking-widest">Qualification</span>
            <span className="text-blue-600 font-black text-2xl">{percentage}%</span>
          </div>
        </div>
      </div>

      {/* Error Message Display */}
      {error && (
        <div className="w-full max-w-lg bg-red-50 border-l-4 border-red-500 text-red-700 px-6 py-4 rounded-r-lg shadow-sm mb-8 animate-fade-in font-medium relative z-20">
          {error}
        </div>
      )}

      <div className="flex flex-col items-center justify-center gap-12 w-full flex-1 relative z-10">
        
        {/* Wheel Container */}
        <div className="relative group perspective-1000">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-blue-900/20 rounded-full blur-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>

           {/* Pointer */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-6 z-30 drop-shadow-xl">
            <div className="w-12 h-14 bg-linear-to-b from-red-600 to-red-800 rounded-lg flex items-end justify-center pb-2 relative ring-2 ring-white shadow-lg">
               <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-10 border-r-10 border-t-14 border-l-transparent border-r-transparent border-t-red-800"></div>
            </div>
          </div>

          {/* The Wheel */}
          <div className="p-3 bg-white rounded-full shadow-2xl shadow-slate-400/50 border-4 border-slate-50">
            <div
                className="w-[300px] h-[300px] md:w-[480px] md:h-[480px] rounded-full overflow-hidden border-8 border-slate-100 relative"
                style={{
                  background: `conic-gradient(${gradientString})`,
                  transform: `rotate(${rotation}deg)`,
                  transition: isSpinning ? "transform 5s cubic-bezier(0.25, 1, 0.5, 1)" : "none",
                }}
            >
                {/* Segments */}
                {prizes.map((_, i) => (
                  <div key={i} className="absolute top-0 left-1/2 w-0.5 h-1/2 bg-white/20 origin-bottom -translate-x-1/2" style={{ transform: `rotate(${i * (360 / prizes.length)}deg)` }} />
                ))}
                
                {/* Prize Labels */}
                {prizes.map((p, i) => {
                  const angle = i * (360 / prizes.length) + (180 / prizes.length);
                  return (
                    <div key={i} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none" style={{ transform: `rotate(${angle}deg)` }}>
                        <div className="h-1/2 flex flex-col justify-start pt-8 md:pt-14 items-center">
                             <span className="font-black text-[10px] md:text-sm uppercase text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] tracking-wider text-center w-24 md:w-32 wrap-break-word leading-tight" style={{ transform: 'rotate(90deg)' }}>
                               {p}
                             </span>
                        </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Center Hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 md:w-24 md:h-24 bg-white rounded-full shadow-[0_0_20px_rgba(0,0,0,0.15)] border-[6px] border-slate-50 z-20 flex items-center justify-center">
            <div className="w-10 h-10 md:w-16 md:h-16 bg-slate-900 rounded-full flex items-center justify-center">
                <span className="text-[10px] md:text-xs font-black text-white/90">STEAM</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="text-center w-full max-w-sm relative z-20">
          <button 
            onClick={spin} 
            disabled={isSpinning || !!error || !!prize} 
            className={`
                w-full py-5 px-8 bg-linear-to-r from-blue-900 via-blue-800 to-blue-900 text-white 
                text-lg md:text-xl font-black uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-blue-900/20
                border-t border-white/20 relative overflow-hidden group
                ${isSpinning || error || prize ? "opacity-50 cursor-not-allowed grayscale" : "hover:scale-105 hover:shadow-2xl hover:shadow-blue-900/40 active:scale-95"} 
                transition-all duration-300
            `}
          >
            <span className="relative z-10">{isSpinning ? "Selecting Prize..." : prize ? "Claim Your Prize" : "Unlock Your Reward"}</span>
            {!isSpinning && !prize && !error && (
              <div className="absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out skew-x-12"></div>
            )}
          </button>
          
          {!isSpinning && !prize && (
            <p className="mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              Official Steam Energy Challenge
            </p>
          )}
        </div>
      </div>

      {/* Prize Modal */}
      {prize && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-fade-in">
             <div className="bg-white rounded-3xl p-2 md:p-3 w-full max-w-md shadow-2xl animate-[fadeIn_0.5s_ease-out_forwards,scaleIn_0.5s_ease-out_forwards] border border-white/20">
                <div className="bg-linear-to-br from-slate-50 to-blue-50 border border-slate-100 rounded-2xl p-8 md:p-12 text-center flex flex-col items-center gap-6 relative overflow-hidden">
                    
                    <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] from-blue-900 via-transparent to-transparent"></div>

                    <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2 shadow-inner ring-8 ring-green-50">
                        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    
                    <div className="space-y-2 z-10">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-[0.2em]">You've Successfully entered the Grand Draw!</h3>
                        <h2 className="text-4xl md:text-5xl font-black text-slate-900 leading-none drop-shadow-sm">{prize}</h2>
                    </div>

                    <div className="w-full bg-white p-6 rounded-xl border-2 border-slate-100 shadow-sm mt-4 relative z-10">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide leading-relaxed">
                            {prize === "Nothing" 
                                ? "Not every spin is a win, but you're still a champion! Grab a Steam Energy drink and try again later." 
                                : "Take a screenshot of this screen immediately and show it to our Power team once you're selected as a winner in the grand draw!"}
                        </p>
                    </div>

                    <button 
                        onClick={() => window.location.href = '/'} 
                        className="mt-4 text-xs font-bold text-blue-900 uppercase tracking-widest hover:text-blue-700 underline underline-offset-8 z-10"
                    >
                        Return to Home
                    </button>
                </div>
             </div>
        </div>
      )}
    </div>
  );
}