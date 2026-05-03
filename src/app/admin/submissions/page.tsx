// src/app/admin/submissions/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  writeBatch,
  doc,
  serverTimestamp,
  where,
  getDocs,
  getDoc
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

interface Submission {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  ip: string;
  score: number;
  total: number;
  percentage: number;
  prize: string;
  submittedAt: Timestamp;
}

// Helper for name normalization
const normalizeName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

export default function SubmissionsPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Toggle States
  const [showRaffle, setShowRaffle] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  
  // Real Prize Filter State
  const [realPrizeNames, setRealPrizeNames] = useState<Set<string>>(new Set());
  const [filterRealOnly, setFilterRealOnly] = useState(false);

  // Deletion State
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Winner Selection State
  const [winnerCount, setWinnerCount] = useState<number>(1);
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);
  const [prizeOnlyFilter, setPrizeOnlyFilter] = useState<boolean>(false);
  const [winners, setWinners] = useState<Submission[]>([]);
  const [showWinnersModal, setShowWinnersModal] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return unsubAuth;
  }, []);

  // Fetch Submissions
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "submissions"),
      orderBy("submittedAt", "desc")
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Submission[];
      setSubmissions(data);
    });

    return unsub;
  }, [user]);

  // Fetch Prizes to identify "Real" prizes
  useEffect(() => {
    if (!user) return;
    
    const fetchPrizes = async () => {
        try {
            const q = query(collection(db, "prizes"));
            const snap = await getDocs(q);
            const realSet = new Set<string>();
            snap.forEach(doc => {
                const data = doc.data();
                // Check if prize is marked as real (defaulting to true if undefined is risky, but logic depends on your prize setup. 
                // Based on previous files, isRealPrize is explicit now.)
                if (data.isRealPrize === true) {
                    realSet.add(data.name);
                }
            });
            setRealPrizeNames(realSet);
        } catch (e) {
            console.error("Error fetching prizes for filter", e);
        }
    };
    fetchPrizes();
  }, [user]);

  // Helper to generate CSV
  const downloadCSV = (data: Submission[], filename: string) => {
    if (data.length === 0) return;

    const headers = ["ID", "Full Name", "Score", "Total", "Percentage", "Prize", "Date", "Time"];
    const rows = data.map(sub => [
        sub.id,
        `"${sub.fullName}"`,
        sub.score,
        sub.total,
        `${sub.percentage}%`,
        sub.prize,
        sub.submittedAt?.toDate().toLocaleDateString() || "",
        sub.submittedAt?.toDate().toLocaleTimeString() || ""
    ]);

    const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- ROBUST DELETE FUNCTIONALITY ---
  const handleDelete = async (submissionId: string, fullName: string) => {
    if (!confirm(`Are you sure you want to completely wipe records for "${fullName}"?\n\nThis will delete:\n1. This submission\n2. Their registration\n3. ALL other records linked to their IP address`)) {
        return;
    }

    setIsDeleting(submissionId);

    try {
        const batch = writeBatch(db);
        const subRef = doc(db, "submissions", submissionId);
        
        batch.delete(subRef);

        const regRef = doc(db, "registrations", submissionId);
        const regSnap = await getDoc(regRef);

        if (regSnap.exists()) {
            const regData = regSnap.data();
            const targetIP = regData.ip;
            const targetNormalizedName = regData.normalizedName;

            batch.delete(regRef);

            if (targetNormalizedName) {
                batch.delete(doc(db, "registrations", `name_${targetNormalizedName}`));
            }

            if (targetIP && targetIP !== "unknown") {
                const ipQuery = query(collection(db, "registrations"), where("ip", "==", targetIP));
                const ipSnap = await getDocs(ipQuery);

                ipSnap.forEach((d) => {
                    if (d.id !== submissionId) {
                        batch.delete(d.ref);
                        batch.delete(doc(db, "submissions", d.id));
                        const dData = d.data();
                        if (dData.normalizedName) {
                            batch.delete(doc(db, "registrations", `name_${dData.normalizedName}`));
                        }
                    }
                });
            }
        } else {
             const fallbackNormalized = normalizeName(fullName);
             batch.delete(doc(db, "registrations", `name_${fallbackNormalized}`));
        }

        await batch.commit();
        alert("Record and all related data wiped successfully.");

    } catch (err: any) {
        console.error("Delete failed:", err);
        alert("Failed to delete records: " + err.message);
    } finally {
        setIsDeleting(null);
    }
  };

  // Fisher-Yates Shuffle Algorithm with Filtering
  const handlePickWinners = () => {
    if (winnerCount <= 0) {
        alert("Please enter a valid number of winners (at least 1).");
        return;
    }
    
    let pool = [...submissions];

    if (minScoreFilter > 0) {
        pool = pool.filter(s => s.score >= minScoreFilter);
    }

    if (prizeOnlyFilter) {
        pool = pool.filter(s => s.prize !== "Nothing");
    }

    if (pool.length === 0) {
        alert("No submissions match your selected criteria.");
        return;
    }

    if (winnerCount > pool.length) {
        alert(`Only ${pool.length} players match your criteria. Cannot pick ${winnerCount} winners.`);
        return;
    }

    setIsRandomizing(true);

    setTimeout(() => {
        const shuffled = [...pool];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }

        const selected = shuffled.slice(0, winnerCount);
        setWinners(selected);
        setShowWinnersModal(true);
        setIsRandomizing(false);
    }, 800);
  };

  // Function to save winners to Firestore and redirect
  const saveWinnersAndRedirect = async () => {
    if (winners.length === 0) return;
    setIsSaving(true);
    
    try {
      const batch = writeBatch(db);
      
      // 1. Create a specific Raffle Name/Event
      const rafflesRef = collection(db, "raffles");
      const newRaffleRef = doc(rafflesRef);
      const now = new Date();
      const raffleName = `Raffle Draw - ${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      
      batch.set(newRaffleRef, {
        name: raffleName,
        createdAt: serverTimestamp(),
        winnerCount: winners.length,
      });

      // 2. Save Winners attached to this Raffle
      const winnersCollectionRef = collection(db, "raffle_winners");

      winners.forEach((winner) => {
        const newDocRef = doc(winnersCollectionRef);
        batch.set(newDocRef, {
          raffleId: newRaffleRef.id,
          raffleName: raffleName,
          originalSubmissionId: winner.id,
          fullName: winner.fullName,
          prize: winner.prize,
          score: winner.score,
          percentage: winner.percentage,
          submittedAt: winner.submittedAt,
          selectedAt: serverTimestamp(),
          giftReceived: false, 
        });
      });

      await batch.commit();
      router.push("/admin/winners");
    } catch (error) {
      console.error("Error saving winners:", error);
      alert("Failed to save winners. Please try again.");
      setIsSaving(false);
    }
  };

  // --- DERIVED STATE: Filtered Submissions ---
  const displayedSubmissions = filterRealOnly 
    ? submissions.filter(s => realPrizeNames.has(s.prize))
    : submissions;

  // --- DERIVED STATE: KPI Logic ---
  // Calculate counts for each Real Prize
  const prizeCounts: Record<string, number> = {};
  submissions.forEach(sub => {
    if (realPrizeNames.has(sub.prize)) {
        prizeCounts[sub.prize] = (prizeCounts[sub.prize] || 0) + 1;
    }
  });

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
    <div className="min-h-screen bg-slate-50 font-sans relative">
      
      {/* --- WINNERS MODAL --- */}
      {showWinnersModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSaving && setShowWinnersModal(false)}></div>
            <div className="bg-white w-full max-w-2xl rounded-sm shadow-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-blue-900 p-6 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="bg-yellow-400 p-2 rounded-full">
                            <svg className="w-6 h-6 text-blue-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                        </div>
                        <div>
                            <h3 className="text-white font-black text-xl uppercase tracking-wider">Congratulations!</h3>
                            <p className="text-blue-200 text-xs font-bold uppercase tracking-widest">Randomly Selected Winners</p>
                        </div>
                    </div>
                    <button onClick={() => setShowWinnersModal(false)} disabled={isSaving} className="text-blue-300 hover:text-white transition-colors disabled:opacity-50">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <div className="space-y-4">
                        {winners.map((winner, idx) => (
                            <div key={winner.id} className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-sm hover:shadow-md transition-shadow">
                                <span className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 text-white font-black text-lg flex items-center justify-center rounded-full shadow-sm">
                                    {idx + 1}
                                </span>
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900 text-lg">{winner.fullName}</h4>
                                    <div className="flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
                                        <span>Score: {winner.percentage}%</span>
                                        <span>Prize: {winner.prize}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-200 text-center shrink-0 flex flex-col sm:flex-row gap-3 justify-center">
                    <button 
                        onClick={() => downloadCSV(winners, `steam_winners_${new Date().toISOString().split('T')[0]}.csv`)}
                        disabled={isSaving}
                        className="bg-slate-200 text-slate-700 px-6 py-3 font-bold text-sm uppercase tracking-widest hover:bg-slate-300 transition-colors disabled:opacity-50"
                    >
                        Export CSV
                    </button>
                    <button 
                        onClick={saveWinnersAndRedirect}
                        disabled={isSaving}
                        className="bg-green-600 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-green-700 transition-colors shadow-lg shadow-green-900/10 flex items-center justify-center gap-2 flex-1"
                    >
                         {isSaving ? (
                             <>
                                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                Saving...
                             </>
                         ) : (
                             <>
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                Save & View Winners List
                             </>
                         )}
                    </button>
                </div>
            </div>
        </div>
      )}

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
                Submissions
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
             <a
              href="/admin"
              className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider transition-colors"
            >
              ← Back to Dashboard
            </a>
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
        
        {/* --- REAL PRIZE KPI CARD --- */}
        {realPrizeNames.size > 0 && (
            <div className="bg-white border border-slate-200 shadow-sm p-6 mb-8 rounded-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="text-xl">🏆</span> Prize Inventory
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {Array.from(realPrizeNames).map((prizeName) => {
                        const count = prizeCounts[prizeName] || 0;
                        const isMaxed = count >= 5; // Hardcoded limit for visual warning
                        
                        return (
                            <div key={prizeName} className={`p-4 rounded-sm border ${isMaxed ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'} transition-all`}>
                                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 truncate" title={prizeName}>
                                    {prizeName}
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className={`text-2xl font-black ${isMaxed ? 'text-red-600' : 'text-green-700'}`}>
                                        {count}
                                    </span>
                                    <span className="text-xs font-bold text-slate-400">/ 5</span>
                                </div>
                                {isMaxed && <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider mt-1 block">Max Reached</span>}
                            </div>
                        );
                    })}
                </div>
            </div>
        )}

        {/* --- ACTION TOOLBAR --- */}
        <div className="flex flex-wrap gap-4 mb-8">
            <button
                onClick={() => setShowRaffle(!showRaffle)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${showRaffle 
                        ? "bg-blue-900 text-white border-blue-900 shadow-lg" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-blue-300 hover:text-blue-900"
                    }
                `}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>
                {showRaffle ? "Hide Raffle System" : "Open Raffle System"}
            </button>

            <button
                onClick={() => setShowDelete(!showDelete)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${showDelete 
                        ? "bg-red-50 text-red-600 border-red-200" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-red-200 hover:text-red-500"
                    }
                `}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                {showDelete ? "Disable Deletion" : "Enable Deletion"}
            </button>
            
            {/* Filter Toggle */}
             <button
                onClick={() => setFilterRealOnly(!filterRealOnly)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${filterRealOnly 
                        ? "bg-green-100 text-green-700 border-green-200" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-green-300 hover:text-green-700"
                    }
                `}
            >
                {filterRealOnly ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                )}
                {filterRealOnly ? "Showing Winners" : "Filter Winners"}
            </button>
        </div>

        {/* --- RAFFLE / WINNER SELECTION TOOLS --- */}
        {showRaffle && (
            <div className="bg-white border border-slate-200 shadow-sm p-6 mb-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 animate-fade-in">
                <div className="flex-1">
                    <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></span>
                        Raffle System
                    </h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">Select winners from the pool based on the criteria below.</p>
                </div>

                {/* Criteria Inputs */}
                <div className="flex flex-col sm:flex-row items-end gap-4 w-full lg:w-auto">
                    
                    {/* Min Score Criteria */}
                    <div className="w-full sm:w-32">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Min. Score</label>
                        <input 
                            type="number"
                            min="0"
                            value={minScoreFilter}
                            onChange={(e) => setMinScoreFilter(parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-50 border border-slate-200 px-3 py-3 text-slate-900 font-bold text-sm focus:outline-none focus:border-blue-900 transition-colors"
                        />
                    </div>

                    {/* Prize Only Checkbox */}
                    <label className="flex items-center gap-3 cursor-pointer h-[46px] px-3 bg-slate-50 border border-slate-200 rounded-sm hover:border-blue-200 transition-colors">
                        <input 
                            type="checkbox"
                            checked={prizeOnlyFilter}
                            onChange={(e) => setPrizeOnlyFilter(e.target.checked)}
                            className="w-4 h-4 text-blue-900 rounded focus:ring-blue-900 border-gray-300"
                        />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Winners Only</span>
                    </label>

                    {/* Winner Count */}
                    <div className="w-full sm:w-32">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Winner Count</label>
                        <input 
                            type="number"
                            min="1"
                            max={submissions.length}
                            value={winnerCount}
                            onChange={(e) => setWinnerCount(parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-50 border border-slate-200 px-3 py-3 text-slate-900 font-bold text-sm focus:outline-none focus:border-blue-900 transition-colors"
                        />
                    </div>

                    <button 
                        onClick={handlePickWinners}
                        disabled={isRandomizing || submissions.length === 0}
                        className={`
                            h-[46px] px-6 bg-blue-900 text-white font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 whitespace-nowrap
                            ${isRandomizing ? "opacity-75 cursor-wait" : ""}
                            ${submissions.length === 0 ? "opacity-50 cursor-not-allowed bg-slate-400 shadow-none" : ""}
                        `}
                    >
                        {isRandomizing ? (
                            <>
                                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                Selecting...
                            </>
                        ) : (
                            "Pick Winners"
                        )}
                    </button>
                </div>
            </div>
        )}

        {/* --- STATS HEADER --- */}
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Player Records</h2>
                <div className="bg-white px-4 py-2 border border-slate-200 shadow-sm text-xs font-bold text-slate-500 uppercase tracking-widest hidden md:block">
                    Total: <span className="text-blue-900 text-sm ml-1">{displayedSubmissions.length}</span> / {submissions.length}
                </div>
            </div>
            
            <button 
                onClick={() => downloadCSV(displayedSubmissions, `steam_challenge_submissions_${new Date().toISOString().split('T')[0]}.csv`)}
                className="group flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:border-green-500 hover:text-green-600 transition-all shadow-sm hover:shadow-md"
            >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-green-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Export CSV
            </button>
        </div>

        {displayedSubmissions.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 border-dashed rounded-sm">
            <p className="text-slate-400 font-medium uppercase tracking-widest text-sm">
                {submissions.length === 0 ? "No submissions recorded yet" : "No submissions match your filter"}
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Row</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Player Name</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Score</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Won</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Timestamp</th>
                        {showDelete && (
                            <th className="px-6 py-4 text-[10px] font-bold text-red-500 uppercase tracking-widest text-right">Delete</th>
                        )}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {displayedSubmissions.map((sub, index) => (
                    <tr
                        key={sub.id}
                        className="hover:bg-blue-50/50 transition-colors group"
                    >
                        <td className="px-6 py-4">
                            <span className="text-xs font-bold text-slate-400 font-mono">
                                #{index + 1}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                            <span className="font-bold text-slate-900 text-sm">{sub.fullName}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                            <div className="flex flex-col items-center">
                                <span className="font-black text-blue-900 text-lg leading-none">{sub.score}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sub.percentage || 0}%</span>
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            <span className={`
                                inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider
                                ${realPrizeNames.has(sub.prize) 
                                    ? 'bg-green-100 text-green-800 border border-green-200 shadow-sm' 
                                    : 'bg-slate-100 text-slate-400'
                                }
                            `}>
                                {sub.prize || "—"}
                                {realPrizeNames.has(sub.prize) && " 🏆"}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex flex-col items-end">
                                <span className="text-xs font-bold text-slate-700">
                                    {sub.submittedAt?.toDate().toLocaleDateString()}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400">
                                    {sub.submittedAt?.toDate().toLocaleTimeString()}
                                </span>
                            </div>
                        </td>
                        {showDelete && (
                            <td className="px-6 py-4 text-right">
                                <button
                                    onClick={() => handleDelete(sub.id, sub.fullName)}
                                    disabled={isDeleting === sub.id}
                                    className={`
                                        text-slate-300 hover:text-red-600 transition-colors
                                        ${isDeleting === sub.id ? "animate-pulse cursor-wait text-red-400" : ""}
                                    `}
                                    title="Delete Record"
                                >
                                    {isDeleting === sub.id ? (
                                        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                    )}
                                </button>
                            </td>
                        )}
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}