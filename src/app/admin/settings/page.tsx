"use client";

import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from "firebase/firestore";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Settings State
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState(""); // <-- ADDED STATE
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) fetchSettings();
      else setLoading(false);
    });
    return unsub;
  }, []);

  const fetchSettings = async () => {
    try {
      const docRef = doc(db, "settings", "general");
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        
        // 1. Load Start Time
        if (data.challengeStartTime) {
          const sDate = data.challengeStartTime.toDate();
          const sIso = new Date(sDate.getTime() - (sDate.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
          setStartTime(sIso);
        }

        // 2. Load End Time (ADDED)
        if (data.challengeEndTime) {
          const eDate = data.challengeEndTime.toDate();
          const eIso = new Date(eDate.getTime() - (eDate.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
          setEndTime(eIso);
        }
      }
    } catch (e) {
      console.error("Error fetching settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const docRef = doc(db, "settings", "general");
      
      // Convert HTML datetime inputs to Firestore Timestamps
      const startTs = startTime ? Timestamp.fromDate(new Date(startTime)) : null;
      const endTs = endTime ? Timestamp.fromDate(new Date(endTime)) : null;

      await setDoc(docRef, {
        challengeStartTime: startTs,
        challengeEndTime: endTs, // <-- SAVING END TIME
        updatedAt: serverTimestamp(),
      }, { merge: true });

      alert("Settings updated successfully!");
    } catch (e: any) {
      alert("Error saving settings: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const clearTimers = async () => {
    if(!confirm("Clear ALL timers? The game will be open indefinitely.")) return;
    setStartTime("");
    setEndTime("");
    setIsSaving(true);
    try {
        await setDoc(doc(db, "settings", "general"), {
            challengeStartTime: null,
            challengeEndTime: null, // <-- CLEARING END TIME
            updatedAt: serverTimestamp()
        }, { merge: true });
        alert("Timers removed.");
    } catch(e) {
        console.error(e);
    } finally {
        setIsSaving(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  if (!user) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Access Denied</div>;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" alt="Steam" className="h-8" />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">System Settings</h1>
          </div>
          <div className="flex gap-4">
            <a href="/admin" className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase">← Dashboard</a>
            <button type="button" onClick={() => signOutAdmin()} className="text-xs font-bold text-red-600 uppercase">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
             <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                ⏱️ Game Schedule
             </h2>
             <p className="text-slate-500 text-xs font-medium mt-1">
                Automate when the game opens and closes.
             </p>
          </div>

          <div className="space-y-6">
            {/* Start Time Input */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Opens At (Start Time)
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
              />
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                * Users see a "Coming Soon" screen before this time.
              </p>
            </div>

            {/* End Time Input (ADDED) */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Closes At (End Time)
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
              />
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                * When this time is reached, the game will automatically close and show a "Thank You" message.
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={saveSettings}
                disabled={isSaving}
                className="flex-1 bg-blue-900 text-white py-3 px-6 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Configuration"}
              </button>
              
              {(startTime || endTime) && (
                  <button
                    onClick={clearTimers}
                    disabled={isSaving}
                    className="bg-red-50 text-red-600 border border-red-100 py-3 px-6 font-bold text-sm uppercase tracking-widest hover:bg-red-100 transition-colors"
                  >
                    Clear All
                  </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}