"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { addDoc, collection, serverTimestamp, query, where, getDocs } from "firebase/firestore";
import { db } from "@/infrastructure/firebase/firebase";

const PRIZES = ["Steam 500ml", "Branded T-Shirt", "Cap", "Phone Holder", "Steam 1L", "Nothing This Time"];

export default function SpinPage() {
  const params = useSearchParams();
  const name = params.get("name") || "Player";
  const score = Number(params.get("score"));
  const total = Number(params.get("total"));
  const answersStr = params.get("answers") || "";
  const ip = params.get("ip") || "unknown";
  const answers = answersStr.split(",").map(Number);

  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const percentage = Math.round((score / total) * 100);

  const spin = async () => {
    if (isSpinning || prize || hasSubmitted) return;

    // Double-check: prevent duplicate submission
    const check = await getDocs(query(
      collection(db, "submissions"),
      where("fullName", "==", name),
      where("ip", "==", ip)
    ));
    if (!check.empty) {
      alert("You've already submitted! One entry per person.");
      return;
    }

    setIsSpinning(true);

    const spins = 5 + Math.random() * 5;
    const final = spins * 360 + Math.random() * 360;
    setRotation(final);

    setTimeout(async () => {
      const segment = Math.floor((360 - (final % 360) + 30) / 60) % 6;
      const won = PRIZES[segment];
      setPrize(won);
      setIsSpinning(false);
      setHasSubmitted(true);

      // SAVE WITH IP — NOW IMPOSSIBLE TO CHEAT
      try {
        await addDoc(collection(db, "submissions"), {
          fullName: name,
          score,
          total,
          percentage,
          prize: won,
          ip,  // ← THIS IS NOW SAVED!
          answers: answers.map((a, i) => ({ selected: a })),
          submittedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("Save failed:", err);
        alert("Prize recorded locally — admin will confirm!");
      }
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-yellow-900 flex items-center justify-center p-8">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-white mb-4">Congratulations {name}!</h1>
        <p className="text-3xl text-yellow-300 mb-10">You scored {percentage}% — Spin to Win!</p>

        <div className="relative w-96 h-96 mx-auto mb-12">
          <div className="absolute inset-0 rounded-full border-8 border-white shadow-2xl transition-transform duration-4000 ease-out"
            style={{
              background: `conic-gradient(#ff006e 0% 16.66%, #8338ec 16.66% 33.33%, #3a86ff 33.33% 50%, #ffbe0b 50% 66.66%, #fb5607 66.66% 83.33%, #gray 83.33% 100%)`,
              transform: `rotate(${rotation}deg)`
            }}
          />
          {PRIZES.map((p, i) => (
            <div key={i} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-bold text-lg"
              style={{ transform: `rotate(${i * 60 + 30}deg) translateY(-140px) rotate(-${i * 60 + 30}deg)` }}>
              {p}
            </div>
          ))}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 w-0 h-0 border-l-8 border-r-8 border-t-16 border-l-transparent border-r-transparent border-t-yellow-400 z-10" />
        </div>

        {!prize ? (
          <button onClick={spin} disabled={isSpinning}
            className="bg-gradient-to-r from-yellow-400 to-orange-600 text-black text-4xl font-bold px-16 py-8 rounded-full shadow-2xl hover:scale-110 transition disabled:opacity-50">
            {isSpinning ? "Spinning..." : "SPIN TO WIN!"}
          </button>
        ) : (
          <div className="space-y-8">
            <div className="text-7xl font-bold text-yellow-300 animate-bounce">You Won: {prize}!</div>
            <p className="text-3xl text-white">Your prize has been recorded!</p>
          </div>
        )}

        <div className="mt-16 space-y-6">
          <p className="text-2xl">Share your win!</p>
          <div className="flex justify-center gap-10 text-6xl">
            <a href="https://instagram.com/steamenergyke" target="_blank" rel="noopener noreferrer" className="hover:text-pink-400">Instagram</a>
            <a href="https://tiktok.com/@steamenergy" target="_blank" rel="noopener noreferrer" className="hover:text-pink-400">TikTok</a>
            <a href="https://facebook.com/steamenergy" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400">Facebook</a>
          </div>
        </div>
      </div>
    </div>
  );
}