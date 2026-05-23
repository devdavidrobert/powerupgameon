"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth } from "@/lib/firebase";
import { settingsService } from "@/services/settingsService";

function toDatetimeLocalValue(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function toMillisFromLocalInput(local: string): number | null {
  if (!local) return null;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

export default function SettingsPage() {
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await settingsService.get();
      setStartTime(toDatetimeLocalValue(data.challengeStartTime));
      setEndTime(toDatetimeLocalValue(data.challengeEndTime));
    } catch (e) {
      console.error("Error fetching settings:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) void fetchSettings();
      else setLoading(false);
    });
    return unsub;
  }, [fetchSettings]);

  const saveSettings = async () => {
    const startMs = toMillisFromLocalInput(startTime);
    const endMs = toMillisFromLocalInput(endTime);

    if (startMs !== null && endMs !== null && endMs <= startMs) {
      alert("End time must be after start time.");
      return;
    }

    setIsSaving(true);
    try {
      await settingsService.update({
        challengeStartTime: startMs,
        challengeEndTime: endMs,
      });
      alert("Settings updated successfully!");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      alert("Error saving settings: " + message);
    } finally {
      setIsSaving(false);
    }
  };

  const clearTimers = async () => {
    if (!confirm("Clear ALL timers? The game will be open indefinitely.")) return;
    setStartTime("");
    setEndTime("");
    setIsSaving(true);
    try {
      await settingsService.clearTimers();
      alert("Timers removed.");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  }
  if (!user) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Access Denied</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Steam"
              className="h-8"
            />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">System Settings</h1>
          </div>
          <div className="flex gap-4">
            <a href="/admin/campaign" className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase">
              ← Dashboard
            </a>
            <button type="button" onClick={() => signOutAdmin()} className="text-xs font-bold text-red-600 uppercase">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              ⏱️ Game Schedule
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">Automate when the game opens and closes.</p>
          </div>

          <div className="space-y-6">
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
                * Users see a &quot;Coming Soon&quot; screen before this time.
              </p>
            </div>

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
                * When this time is reached, the game will automatically close and show a &quot;Thank You&quot;
                message.
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => void saveSettings()}
                disabled={isSaving}
                className="flex-1 bg-blue-900 text-white py-3 px-6 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Configuration"}
              </button>

              {(startTime || endTime) && (
                <button
                  onClick={() => void clearTimers()}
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
