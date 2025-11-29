"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  writeBatch,
  doc,
  where,
  getDocs,
  getDoc
} from "firebase/firestore";
// Inline Firebase imports to resolve path issues
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";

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
  ip?: string;
  score: number;
  total: number;
  percentage: number;
  prize: string;
  submittedAt: Timestamp;
}

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // View States (New)
  const [showRaffle, setShowRaffle] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  // Winner Selection State
  const [winnerCount, setWinnerCount] = useState<number>(1);
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);
  const [prizeOnlyFilter, setPrizeOnlyFilter] = useState<boolean>(false);
  const [winners, setWinners] = useState<Submission[]>([]);
  const [showWinnersModal, setShowWinnersModal] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  
  // Delete State
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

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

  const normalizeName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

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
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowWinnersModal(false)}></div>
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
                    <button onClick={() => setShowWinnersModal(false)} className="text-blue-300 hover:text-white transition-colors">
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
                        className="bg-green-600 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-green-700 transition-colors shadow-lg shadow-green-900/10 flex items-center justify-center gap-2"
                    >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Export Winners
                    </button>
                    <button 
                        onClick={() => setShowWinnersModal(false)}
                        className="bg-slate-900 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10"
                    >
                        Close Results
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
                onClick={() => signOut(auth)} 
                className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider border border-red-100 bg-red-50 px-4 py-2 rounded-sm hover:bg-red-100 transition-colors"
            >
                Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        
        {/* --- ADMIN TOOLBAR (Toggle Views) --- */}
        <div className="flex flex-wrap gap-4 mb-8">
            <button
                onClick={() => setShowRaffle(!showRaffle)}
                className={`px-5 py-3 text-xs font-bold uppercase tracking-widest border rounded-sm transition-all shadow-sm ${
                    showRaffle 
                    ? "bg-slate-800 border-slate-800 text-white" 
                    : "bg-white border-slate-200 text-slate-500 hover:border-blue-900 hover:text-blue-900"
                }`}
            >
                {showRaffle ? "Close Raffle System" : "Open Raffle System"}
            </button>

            <button
                onClick={() => setShowDelete(!showDelete)}
                className={`px-5 py-3 text-xs font-bold uppercase tracking-widest border rounded-sm transition-all shadow-sm ${
                    showDelete 
                    ? "bg-red-50 border-red-200 text-red-600" 
                    : "bg-white border-slate-200 text-slate-500 hover:border-red-400 hover:text-red-500"
                }`}
            >
                {showDelete ? "Lock Records" : "Manage Records"}
            </button>
        </div>

        {/* --- RAFFLE / WINNER SELECTION TOOLS (Conditional) --- */}
        {showRaffle && (
            <div className="bg-white border border-slate-200 shadow-sm p-6 mb-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 animate-fade-in">
                <div className="flex-1">
                    <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></span>
                        Raffle System
                    </h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">Select winners from the pool based on the criteria below.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-end gap-4 w-full lg:w-auto">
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

                    <label className="flex items-center gap-3 cursor-pointer h-[46px] px-3 bg-slate-50 border border-slate-200 rounded-sm hover:border-blue-200 transition-colors">
                        <input 
                            type="checkbox"
                            checked={prizeOnlyFilter}
                            onChange={(e) => setPrizeOnlyFilter(e.target.checked)}
                            className="w-4 h-4 text-blue-900 rounded focus:ring-blue-900 border-gray-300"
                        />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Winners Only</span>
                    </label>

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
                        {isRandomizing ? "Selecting..." : "Pick Winners"}
                    </button>
                </div>
            </div>
        )}

        {/* --- STATS HEADER --- */}
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Player Records</h2>
                <div className="bg-white px-4 py-2 border border-slate-200 shadow-sm text-xs font-bold text-slate-500 uppercase tracking-widest hidden md:block">
                    Total: <span className="text-blue-900 text-sm ml-1">{submissions.length}</span>
                </div>
            </div>
            
            <button 
                onClick={() => downloadCSV(submissions, `steam_challenge_submissions_${new Date().toISOString().split('T')[0]}.csv`)}
                className="group flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:border-green-500 hover:text-green-600 transition-all shadow-sm hover:shadow-md"
            >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-green-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Export CSV
            </button>
        </div>

        {submissions.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 border-dashed rounded-sm">
            <p className="text-slate-400 font-medium uppercase tracking-widest text-sm">No submissions recorded yet</p>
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
                        
                        {/* Conditional Actions Header */}
                        {showDelete && (
                            <th className="px-6 py-4 text-[10px] font-bold text-red-500 uppercase tracking-widest text-right">Actions</th>
                        )}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {submissions.map((sub, index) => (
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
                                ${sub.prize === 'Nothing' ? 'bg-slate-100 text-slate-400' : 'bg-green-50 text-green-700 border border-green-100'}
                            `}>
                                {sub.prize || "—"}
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

                        {/* Conditional Delete Button */}
                        {showDelete && (
                            <td className="px-6 py-4 text-right">
                                <button 
                                    onClick={() => handleDelete(sub.id, sub.fullName)}
                                    disabled={isDeleting === sub.id}
                                    className={`text-red-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition-colors ${isDeleting === sub.id ? 'opacity-50' : ''}`}
                                    title="Delete & Wipe Records"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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