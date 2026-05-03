// src/app/admin/winners/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  doc,
  updateDoc,
  where
} from "firebase/firestore";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";

// --- INLINE FIREBASE INITIALIZATION ---
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
// --------------------------------------

interface Raffle {
  id: string;
  name: string;
  createdAt: Timestamp;
  winnerCount: number;
}

interface RaffleWinner {
  id: string;
  fullName: string;
  prize: string;
  score: number;
  percentage: number;
  selectedAt: Timestamp;
  giftReceived: boolean;
  raffleId: string;
}

export default function WinnersPage() {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [winners, setWinners] = useState<RaffleWinner[]>([]);
  
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Auth Status
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

  // Fetch List of Raffles (The initial view)
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "raffles"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Raffle[];
      setRaffles(data);
    });

    return unsub;
  }, [user]);

  // Fetch Winners when a raffle is selected
  useEffect(() => {
    if (!user || !selectedRaffle) return;

    // We filter winners by the selected Raffle ID
    const q = query(
      collection(db, "raffle_winners"),
      where("raffleId", "==", selectedRaffle.id)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as RaffleWinner[];
      
      // Sort client-side to avoid complex index requirements for now
      data.sort((a, b) => {
         // Sort by gift received (false first), then by name
         if (a.giftReceived === b.giftReceived) {
             return a.fullName.localeCompare(b.fullName);
         }
         return a.giftReceived ? 1 : -1;
      });
      
      setWinners(data);
    });

    return unsub;
  }, [user, selectedRaffle]);

  const toggleGiftReceived = async (winnerId: string, currentStatus: boolean) => {
    try {
      const winnerRef = doc(db, "raffle_winners", winnerId);
      await updateDoc(winnerRef, {
        giftReceived: !currentStatus
      });
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status.");
    }
  };

  const downloadCSV = () => {
    if (winners.length === 0) return;

    const headers = ["Full Name", "Prize", "Score", "Selected Date", "Gift Received"];
    const rows = winners.map(w => [
        `"${w.fullName}"`,
        w.prize,
        `${w.percentage}%`,
        w.selectedAt?.toDate().toLocaleDateString() || "",
        w.giftReceived ? "Yes" : "No"
    ]);

    const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `raffle_winners_${selectedRaffle?.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900 uppercase tracking-widest mb-4">Access Denied</h1>
             <a href="/admin" className="text-blue-900 underline hover:text-blue-700">Return to Login</a>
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
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
                {selectedRaffle ? selectedRaffle.name : "Raffle History"}
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
             <button
              onClick={() => selectedRaffle ? setSelectedRaffle(null) : window.location.href='/admin'}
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
        
        {/* VIEW 1: LIST OF RAFFLES */}
        {!selectedRaffle && (
          <>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Past Raffle Draws</h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">Select a raffle to view winners and distribute prizes.</p>
                </div>
            </div>

            {raffles.length === 0 ? (
            <div className="text-center py-20 bg-white border border-slate-200 border-dashed rounded-sm">
                <p className="text-slate-400 font-medium uppercase tracking-widest text-sm">No raffles run yet</p>
                <a href="/admin/submissions" className="inline-block mt-4 text-blue-900 font-bold text-xs uppercase tracking-wider underline">Go to Submissions to Run a Raffle</a>
            </div>
            ) : (
            <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Raffle Name</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Date Run</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Total Winners</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {raffles.map((raffle) => (
                        <tr
                            key={raffle.id}
                            onClick={() => setSelectedRaffle(raffle)}
                            className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                        >
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-blue-900 group-hover:scale-125 transition-transform"></div>
                                    <span className="font-bold text-slate-900 text-sm group-hover:text-blue-900">{raffle.name}</span>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <span className="text-xs font-medium text-slate-500">
                                    {raffle.createdAt?.toDate().toLocaleDateString()} <span className="text-slate-300">|</span> {raffle.createdAt?.toDate().toLocaleTimeString()}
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
                        ))}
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
                    <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Prize Distribution List</h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">Manage and track gift distribution for <strong>{selectedRaffle.name}</strong>.</p>
                </div>
                
                <button 
                    onClick={downloadCSV}
                    className="group flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:border-green-500 hover:text-green-600 transition-all shadow-sm hover:shadow-md"
                >
                    <svg className="w-4 h-4 text-slate-400 group-hover:text-green-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Export List
                </button>
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden animate-fade-in">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest w-20 text-center">Gift Sent</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Player Name</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Score</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Selected On</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {winners.map((winner) => (
                        <tr
                            key={winner.id}
                            className={`transition-colors group ${winner.giftReceived ? 'bg-green-50/30' : 'hover:bg-slate-50'}`}
                        >
                            <td className="px-6 py-4 text-center">
                               <label className="relative inline-flex items-center justify-center cursor-pointer p-2">
                                 <input 
                                    type="checkbox" 
                                    className="peer sr-only"
                                    checked={winner.giftReceived}
                                    onChange={() => toggleGiftReceived(winner.id, winner.giftReceived)}
                                 />
                                 <div className="w-6 h-6 border-2 border-slate-300 rounded peer-checked:bg-green-500 peer-checked:border-green-500 transition-all flex items-center justify-center">
                                    <svg className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                 </div>
                               </label>
                            </td>
                            <td className="px-6 py-4">
                                <span className={`font-bold text-sm ${winner.giftReceived ? 'text-green-800' : 'text-slate-900'}`}>{winner.fullName}</span>
                            </td>
                            <td className="px-6 py-4">
                                <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2 py-1 rounded-sm uppercase tracking-wide">
                                    {winner.prize}
                                </span>
                            </td>
                            <td className="px-6 py-4">
                                 <span className="text-xs font-bold text-slate-500">{winner.percentage}%</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex flex-col items-end">
                                    <span className="text-xs font-bold text-slate-700">
                                        {winner.selectedAt?.toDate().toLocaleDateString()}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-400">
                                        {winner.selectedAt?.toDate().toLocaleTimeString()}
                                    </span>
                                </div>
                            </td>
                        </tr>
                        ))}
                        {winners.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium text-sm">
                                    No winners found for this raffle.
                                </td>
                            </tr>
                        )}
                    </tbody>
                    </table>
                </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}