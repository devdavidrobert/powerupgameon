"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
} from "firebase/firestore";
import { db, auth } from "@/infrastructure/firebase/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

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

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Player Records</h2>
            <div className="bg-white px-4 py-2 border border-slate-200 shadow-sm text-xs font-bold text-slate-500 uppercase tracking-widest">
                Total: <span className="text-blue-900 text-sm ml-1">{submissions.length}</span>
            </div>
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
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Rank</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Player Name</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Score</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Won</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">IP Address</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Timestamp</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {submissions.map((sub, index) => (
                    <tr
                        key={sub.id}
                        className="hover:bg-blue-50/50 transition-colors group"
                    >
                        <td className="px-6 py-4">
                            <span className={`
                                inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs
                                ${index === 0 ? "bg-yellow-400 text-white shadow-sm" : 
                                  index === 1 ? "bg-slate-300 text-white" : 
                                  index === 2 ? "bg-orange-400 text-white" : "bg-slate-100 text-slate-500"}
                            `}>
                                {index + 1}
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
                        <td className="px-6 py-4">
                            <span className="font-mono text-xs text-slate-400">{sub.ip}</span>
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