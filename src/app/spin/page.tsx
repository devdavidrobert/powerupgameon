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
  orderBy 
} from "firebase/firestore";
import { db } from "@/infrastructure/firebase/firebase";
import confetti from "canvas-confetti";

// Professional Brand Palette
const SEGMENT_COLORS = [
  "#002060", // Steam Deep Blue
  "#F59E0B", // Gold
  "#F8FAFC", // Slate White
  "#334155", // Slate Dark
];

function SpinWheel() {
  const params = useSearchParams();
  
  const name = params.get("name") || "Player";
  const score = Number(params.get("score") || 0);
  const total = Number(params.get("total") || 10);
  const answersStr = params.get("answers") || "";
  const ip = params.get("ip") || "unknown";
  const answers = answersStr ? answersStr.split(",").map(Number) : [];

  // State
  const [prizes, setPrizes] = useState<string[]>([]);
  const [loadingPrizes, setLoadingPrizes] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [error, setError] = useState("");

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  // 1. Fetch Prizes from Firestore on Mount
  useEffect(() => {
    const fetchPrizes = async () => {
      try {
        const q = query(collection(db, "prizes"), orderBy("order"));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const fetchedPrizes = snapshot.docs.map(doc => doc.data().name as string);
          setPrizes(fetchedPrizes);
        } else {
          // Fallback if DB is empty to prevent crash
          setPrizes(["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]); 
        }
      } catch (err) {
        console.error("Failed to fetch prizes", err);
        setPrizes(["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]);
      } finally {
        setLoadingPrizes(false);
      }
    };

    fetchPrizes();
  }, []);

  // Trigger confetti on win
  const triggerWinEffect = () => {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#002060', '#F59E0B']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#FFFFFF', '#002060']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  const spin = async () => {
    if (isSpinning || prize || hasSubmitted || prizes.length === 0) return;
    setError("");

    setIsSpinning(true);

    // 2. Check for duplicates BEFORE spinning
    try {
      const q = query(
        collection(db, "submissions"),
        where("fullName", "==", name),
        where("ip", "==", ip)
      );
      const check = await getDocs(q);
      
      if (!check.empty) {
        setError("You have already played! Prizes are limited to one per person.");
        setIsSpinning(false);
        return;
      }
    } catch (err) {
      console.error("Verification failed", err);
    }

    // 3. Calculate Spin Logic Dynamically
    const spins = 5; // Minimum spins
    const randomDegrees = Math.random() * 360;
    const finalRotation = rotation + (spins * 360) + randomDegrees;
    
    setRotation(finalRotation);

    // 4. Wait for animation to finish
    setTimeout(async () => {
      const segmentCount = prizes.length;
      const segmentAngle = 360 / segmentCount;

      // Calculate winner
      const actualDeg = finalRotation % 360;
      
      // Calculate pointer position relative to wheel
      // Offset centers the segment under the pointer (half of segmentAngle)
      const offset = segmentAngle / 2;
      const pointerDeg = (360 - actualDeg + offset) % 360; 
      
      const segmentIndex = Math.floor(pointerDeg / segmentAngle) % segmentCount;
      
      const won = prizes[segmentIndex];
      setPrize(won);
      setIsSpinning(false);
      setHasSubmitted(true);

      if (won !== "Nothing") {
        triggerWinEffect();
      }

      // 5. Save Submission
      try {
        await addDoc(collection(db, "submissions"), {
          fullName: name,
          score,
          total,
          percentage,
          prize: won,
          ip,
          answers: answers.map((a) => ({ selected: a })),
          submittedAt: serverTimestamp(),
          userAgent: navigator.userAgent
        });
      } catch (err) {
        console.error("Save failed:", err);
      }
    }, 4000);
  };

  // Generate Conic Gradient String dynamically
  const gradientString = prizes.map((_, i) => {
    const segmentAngle = 100 / prizes.length; // Percentage based
    const start = i * segmentAngle;
    const end = (i + 1) * segmentAngle;
    // Cycle through colors
    const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
    return `${color} ${start}% ${end}%`;
  }).join(", ");

  if (loadingPrizes) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-900"></div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Loading Prize Data...</p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-start w-full max-w-6xl mx-auto px-4 py-12 min-h-screen">
      
      {/* Header Info */}
      <div className="text-center mb-12 animate-fade-in flex flex-col items-center w-full">
          <img 
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
            alt="Steam Energy" 
            className="h-16 md:h-20 object-contain mb-6"
          />
          
          <div className="flex items-center gap-6 text-sm font-medium text-slate-500 border-b border-slate-200 pb-4">
            <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Player</span>
                <span className="text-slate-900 font-bold">{name}</span>
            </div>
            <div className="w-px h-8 bg-slate-200"></div>
            <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Score</span>
                <span className="text-blue-900 font-bold">{percentage}%</span>
            </div>
          </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 px-6 py-4 rounded-lg mb-8 flex items-center gap-3 animate-pulse max-w-lg text-center shadow-sm">
           <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
           <span className="text-sm font-semibold">{error}</span>
        </div>
      )}

      {/* MAIN LAYOUT: Wheel + Interaction */}
      <div className="flex flex-col lg:flex-row items-center justify-center gap-16 lg:gap-24 w-full flex-1">
        
        {/* WHEEL CONTAINER */}
        <div className="relative w-[340px] h-[340px] md:w-[480px] md:h-[480px] group flex-shrink-0">
            
            <div className="absolute inset-4 rounded-full bg-slate-200/50 blur-2xl transform translate-y-4"></div>

            {/* POINTER */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-30 filter drop-shadow-md">
                <div className="w-10 h-12 bg-slate-800 rounded-b-md flex items-center justify-center relative">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-full bg-slate-600/30"></div>
                    <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-red-600 mt-6"></div>
                </div>
            </div>

            {/* THE WHEEL */}
            <div 
            className="w-full h-full rounded-full border-[16px] border-white shadow-[0_4px_24px_rgba(0,0,0,0.08)] overflow-hidden relative z-20 bg-white ring-1 ring-slate-100"
            style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning ? "transform 4s cubic-bezier(0.2, 0.8, 0.2, 1)" : "none"
            }}
            >
            {/* Segments Background */}
            <div 
                className="absolute inset-0 w-full h-full"
                style={{ background: `conic-gradient(${gradientString})` }}
            />

            {/* Lines between segments */}
            {prizes.map((_, i) => (
                <div 
                key={`line-${i}`}
                className="absolute top-0 left-1/2 w-[1px] h-1/2 bg-white/40 origin-bottom -translate-x-1/2 z-10"
                style={{ transform: `rotate(${i * (360 / prizes.length)}deg)` }}
                />
            ))}

            {/* LABELS */}
            {prizes.map((p, i) => {
                const segmentAngle = 360 / prizes.length;
                const rotationAngle = i * segmentAngle + (segmentAngle / 2);
                const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
                const isDarkBg = ['#002060', '#334155'].includes(color);

                return (
                    <div 
                    key={i} 
                    className="absolute top-1/2 left-1/2 w-32 md:w-40 z-20 text-center flex items-center justify-center"
                    style={{ 
                        // Complex transform to position text correctly in center of segment
                        transform: `
                          translate(-50%, -50%) 
                          rotate(${rotationAngle}deg) 
                          translateY(-110px) 
                          rotate(90deg)
                        ` 
                    }}
                    >
                    <span 
                        className={`
                            font-bold text-[10px] md:text-xs uppercase tracking-wider leading-tight px-2 font-sans
                            ${isDarkBg ? 'text-white' : 'text-slate-900'}
                        `}
                    >
                        {p}
                    </span>
                    </div>
                );
            })}
            </div>

            {/* CENTER HUB */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 md:w-24 md:h-24 bg-white rounded-full shadow-[0_4px_10px_rgba(0,0,0,0.1)] border-[8px] border-slate-50 z-30 flex items-center justify-center">
                <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center shadow-inner">
                    <div className="w-3 h-3 bg-white rounded-full"></div>
                </div>
            </div>
        </div>

        {/* CONTROLS / RESULTS AREA */}
        <div className="flex flex-col items-center justify-center w-full max-w-sm">
            {!prize ? (
            <div className="text-center w-full">
                 <button 
                    onClick={spin} 
                    disabled={isSpinning || !!error || prizes.length === 0}
                    className={`
                    w-full relative overflow-hidden bg-blue-900 text-white
                    text-lg font-bold uppercase tracking-[0.2em] py-5 px-10 rounded-sm
                    shadow-xl shadow-blue-900/20 transform transition-all duration-300
                    border border-blue-800
                    ${isSpinning ? 'opacity-90 cursor-wait' : 'hover:bg-blue-800 hover:-translate-y-1 active:translate-y-0'}
                    ${(!!error || prizes.length === 0) ? 'opacity-50 grayscale cursor-not-allowed' : ''}
                    `}
                >
                    {isSpinning ? "Processing..." : "Spin to Win"}
                </button>
                 <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mt-6">
                    Test your luck for exclusive merchandise
                 </p>
            </div>
            ) : (
            <div className="w-full animate-[fadeIn_0.5s_ease-out]">
                <div className="bg-white p-8 md:p-10 text-center shadow-2xl border border-slate-100 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-900 via-yellow-500 to-blue-900"></div>
                    
                    <p className="text-slate-400 uppercase tracking-widest text-[10px] font-bold mb-4">Spin Result</p>
                    
                    <div className="mb-8">
                        <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-2 leading-tight">
                        {prize}
                        </h2>
                        {prize === "Nothing" && <span className="text-slate-400 text-sm">Better luck next time</span>}
                    </div>
                    
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-sm">
                        <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide">
                            {prize === "Nothing" ? "Thank you for participating" : "📸 Screenshot to claim"}
                        </p>
                    </div>
                </div>
                
                <button 
                    onClick={() => window.location.href = '/'} 
                    className="mt-6 text-slate-400 text-xs font-bold uppercase tracking-widest hover:text-slate-600 transition-colors"
                >
                    Back to Home
                </button>
            </div>
            )}
        </div>
      </div>

      <div className="mt-16 py-6 text-center w-full border-t border-slate-100">
        <div className="flex flex-col items-center justify-center gap-4 opacity-100 transition-opacity">
            <img 
                src="https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png" 
                alt="Kenafric Beverages" 
                className="h-8 md:h-10 object-contain" 
            />
        </div>
      </div>
    </div>
  );
}

export default function SpinPage() {
  return (
    <div className="min-h-screen bg-white overflow-x-hidden relative selection:bg-blue-100 selection:text-blue-900">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none"></div>
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-slate-400 text-sm font-bold animate-pulse font-sans tracking-widest uppercase">Initializing System...</div>}>
        <SpinWheel />
      </Suspense>
    </div>
  );
}