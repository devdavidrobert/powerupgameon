"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { signOutAdmin } from "@/lib/adminSession";
import { raffleService, type Raffle, type RaffleWinner } from "@/services/raffleService";

export default function WinnersPage() {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [winners, setWinners] = useState<RaffleWinner[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [rafflesLoading, setRafflesLoading] = useState(false);
  const [winnersLoading, setWinnersLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Auth ──────────────────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  // ── Load raffle list via REST API ─────────────────────────────────
  const loadRaffles = useCallback(async () => {
    setRafflesLoading(true);
    setError(null);
    try {
      const data = await raffleService.getAllRaffles();
      // Sort newest-first client-side (API returns them ordered by createdAt desc already).
      setRaffles(data);
    } catch (err) {
      console.error("Failed to load raffles:", err);
      setError("Failed to load raffles. Please refresh.");
    } finally {
      setRafflesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadRaffles();
  }, [user, loadRaffles]);

  // ── Load winners for selected raffle via REST API ─────────────────
  const loadWinners = useCallback(async (raffle: Raffle) => {
    setWinnersLoading(true);
    setError(null);
    try {
      const data = await raffleService.getWinners(raffle.id);
      // Sort: pending gifts first, then alphabetically by name.
      const sorted = [...data].sort((a, b) => {
        if (a.giftReceived === b.giftReceived) {
          return a.fullName.localeCompare(b.fullName);
        }
        return a.giftReceived ? 1 : -1;
      });
      setWinners(sorted);
    } catch (err) {
      console.error("Failed to load winners:", err);
      setError("Failed to load winners. Please try again.");
    } finally {
      setWinnersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || !selectedRaffle) return;
    loadWinners(selectedRaffle);
  }, [user, selectedRaffle, loadWinners]);

  // ── Toggle gift status via REST API ──────────────────────────────
  const toggleGiftReceived = async (winner: RaffleWinner) => {
    if (updatingId === winner.id) return;
    setUpdatingId(winner.id);
    try {
      await raffleService.updateGiftStatus(winner.id, !winner.giftReceived);
      // Optimistic UI update — re-sort after toggle.
      setWinners((prev) => {
        const updated = prev.map((w) =>
          w.id === winner.id ? { ...w, giftReceived: !w.giftReceived } : w
        );
        return [...updated].sort((a, b) => {
          if (a.giftReceived === b.giftReceived) {
            return a.fullName.localeCompare(b.fullName);
          }
          return a.giftReceived ? 1 : -1;
        });
      });
    } catch (err) {
      console.error("Error updating gift status:", err);
      alert("Failed to update status. Please try again.");
      // Reload to restore consistent state.
      if (selectedRaffle) await loadWinners(selectedRaffle);
    } finally {
      setUpdatingId(null);
    }
  };

  // ── CSV export ───────────────────────────────────────────────────
  const downloadCSV = () => {
    if (winners.length === 0) return;

    const headers = ["Full Name", "Prize", "Score", "Selected Date", "Gift Received"];
    const rows = winners.map((w) => [
      `"${w.fullName}"`,
      w.prize,
      `${w.percentage}%`,
      w.selectedAt ? new Date(w.selectedAt).toLocaleDateString() : "",
      w.giftReceived ? "Yes" : "No",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `raffle_winners_${selectedRaffle?.name.replace(/\s+/g, "_") ?? "export"}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ── Guard states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-lg font-bold text-slate-900 uppercase tracking-widest mb-4">
            Access Denied
          </h1>
          <a href="/admin/campaign" className="text-blue-900 underline hover:text-blue-700">
            Return to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Steam Energy"
              className="h-8 object-contain"
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
              {selectedRaffle ? selectedRaffle.name : "Raffle History"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() =>
                selectedRaffle
                  ? setSelectedRaffle(null)
                  : (window.location.href = "/admin/campaign")
              }
              className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider transition-colors"
            >
              ← {selectedRaffle ? "Back to All Raffles" : "Back to Dashboard"}
            </button>
            <button
              onClick={() => signOutAdmin()}
              className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider border border-red-100 bg-red-50 px-4 py-2 rounded-sm hover:bg-red-100 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Error banner */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-sm text-sm font-medium flex justify-between items-center">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600 font-bold ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* VIEW 1: LIST OF RAFFLES */}
        {!selectedRaffle && (
          <>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  Past Raffle Draws
                </h2>
                <p className="text-slate-500 text-xs font-medium mt-1">
                  Select a raffle to view winners and distribute prizes.
                </p>
              </div>
              <button
                onClick={loadRaffles}
                disabled={rafflesLoading}
                className="text-xs font-bold text-blue-900 hover:text-blue-700 uppercase tracking-wider disabled:opacity-50"
              >
                {rafflesLoading ? "Refreshing…" : "↻ Refresh"}
              </button>
            </div>

            {rafflesLoading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900" />
              </div>
            ) : raffles.length === 0 ? (
              <div className="text-center py-20 bg-white border border-slate-200 border-dashed rounded-sm">
                <p className="text-slate-400 font-medium uppercase tracking-widest text-sm">
                  No raffles run yet
                </p>
                <a
                  href="/admin/submissions"
                  className="inline-block mt-4 text-blue-900 font-bold text-xs uppercase tracking-wider underline"
                >
                  Go to Submissions to Run a Raffle
                </a>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        Raffle Name
                      </th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        Date Run
                      </th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">
                        Total Winners
                      </th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {raffles.map((raffle) => {
                      const createdDate = raffle.createdAt
                        ? new Date(raffle.createdAt)
                        : null;
                      return (
                        <tr
                          key={raffle.id}
                          onClick={() => setSelectedRaffle(raffle)}
                          className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full bg-blue-900 group-hover:scale-125 transition-transform" />
                              <span className="font-bold text-slate-900 text-sm group-hover:text-blue-900">
                                {raffle.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs font-medium text-slate-500">
                              {createdDate
                                ? `${createdDate.toLocaleDateString()} | ${createdDate.toLocaleTimeString()}`
                                : "—"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-block bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold">
                              {raffle.winnerCount} Winners
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="text-xs font-bold text-blue-900 uppercase tracking-wider group-hover:underline">
                              View Winners →
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* VIEW 2: WINNERS LIST FOR SELECTED RAFFLE */}
        {selectedRaffle && (
          <>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  Prize Distribution List
                </h2>
                <p className="text-slate-500 text-xs font-medium mt-1">
                  Manage and track gift distribution for{" "}
                  <strong>{selectedRaffle.name}</strong>.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => loadWinners(selectedRaffle)}
                  disabled={winnersLoading}
                  className="text-xs font-bold text-blue-900 hover:text-blue-700 uppercase tracking-wider disabled:opacity-50"
                >
                  {winnersLoading ? "Refreshing…" : "↻ Refresh"}
                </button>
                <button
                  onClick={downloadCSV}
                  className="group flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:border-green-500 hover:text-green-600 transition-all shadow-sm hover:shadow-md"
                >
                  <svg
                    className="w-4 h-4 text-slate-400 group-hover:text-green-500 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Export List
                </button>
              </div>
            </div>

            {winnersLoading ? (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900" />
              </div>
            ) : (
              <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden animate-fade-in">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest w-20 text-center">
                          Gift Sent
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                          Player Name
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                          Prize
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                          Score
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">
                          Selected On
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {winners.map((winner) => {
                        const selectedDate = winner.selectedAt
                          ? new Date(winner.selectedAt)
                          : null;
                        const isUpdating = updatingId === winner.id;

                        return (
                          <tr
                            key={winner.id}
                            className={`transition-colors group ${
                              winner.giftReceived ? "bg-green-50/30" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="px-6 py-4 text-center">
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => toggleGiftReceived(winner)}
                                className={`
                                  relative w-6 h-6 border-2 rounded transition-all flex items-center justify-center mx-auto
                                  ${isUpdating ? "opacity-50 cursor-wait" : "cursor-pointer"}
                                  ${
                                    winner.giftReceived
                                      ? "bg-green-500 border-green-500"
                                      : "bg-white border-slate-300 hover:border-green-400"
                                  }
                                `}
                                aria-label={
                                  winner.giftReceived ? "Mark gift not received" : "Mark gift received"
                                }
                              >
                                {isUpdating ? (
                                  <svg
                                    className="animate-spin w-3 h-3 text-white"
                                    viewBox="0 0 24 24"
                                  >
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                      fill="none"
                                    />
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    />
                                  </svg>
                                ) : winner.giftReceived ? (
                                  <svg
                                    className="w-4 h-4 text-white"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={3}
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                ) : null}
                              </button>
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`font-bold text-sm ${
                                  winner.giftReceived ? "text-green-800" : "text-slate-900"
                                }`}
                              >
                                {winner.fullName}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2 py-1 rounded-sm uppercase tracking-wide">
                                {winner.prize}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-bold text-slate-500">
                                {winner.percentage}%
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex flex-col items-end">
                                <span className="text-xs font-bold text-slate-700">
                                  {selectedDate ? selectedDate.toLocaleDateString() : "—"}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400">
                                  {selectedDate ? selectedDate.toLocaleTimeString() : ""}
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {winners.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-6 py-12 text-center text-slate-400 font-medium text-sm"
                          >
                            No winners found for this raffle.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}