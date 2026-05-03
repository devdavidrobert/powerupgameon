"use client";

import { useState, useEffect } from "react";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  getDocs, 
  where,
  writeBatch,
  getDoc
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";

interface Registration {
  id: string; // This is the fingerprint
  fullName: string;
  normalizedName: string;
  ip: string;
  registeredAt: any;
  userAgent: string;
  isBlocked?: boolean; // For name_ blocks
}

interface Submission {
  id: string;
}

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [submissions, setSubmissions] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  // Fetch Data
  useEffect(() => {
    if (!user) return;

    // 1. Fetch Submissions (to cross-reference)
    const subQuery = query(collection(db, "submissions"));
    const unsubSub = onSnapshot(subQuery, (snap) => {
      const subIds = new Set(snap.docs.map(d => d.id));
      setSubmissions(subIds);
    });

    // 2. Fetch Registrations (Real users only, ignore 'name_' blocks for the main list)
    const regQuery = query(
      collection(db, "registrations"), 
      orderBy("registeredAt", "desc")
    );
    
    const unsubReg = onSnapshot(regQuery, (snap) => {
      const regs = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as Registration))
        // Filter out the "name_block" documents to keep the list clean
        .filter(r => !r.id.startsWith("name_"));
      setRegistrations(regs);
    });

    return () => {
      unsubSub();
      unsubReg();
    };
  }, [user]);

  const handleDelete = async (reg: Registration) => {
    if (!confirm(`Delete registration for "${reg.fullName}"?\n\nThis will allow them to play again.`)) return;

    setDeletingId(reg.id);
    try {
      const batch = writeBatch(db);

      // 1. Delete the main registration (Fingerprint ID)
      const regRef = doc(db, "registrations", reg.id);
      batch.delete(regRef);

      // 2. Delete the Name Block (name_ normalized)
      if (reg.normalizedName) {
        const nameBlockRef = doc(db, "registrations", `name_${reg.normalizedName}`);
        batch.delete(nameBlockRef);
      }

      // 3. Delete Submission if it exists (Cleanup)
      if (submissions.has(reg.id)) {
        const subRef = doc(db, "submissions", reg.id);
        batch.delete(subRef);
      }

      await batch.commit();
    } catch (err: any) {
      alert("Error deleting: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div></div>;
  
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
        <p className="text-slate-500 font-bold uppercase tracking-widest">Access Denied</p>
        <a href="/admin" className="text-blue-900 underline font-bold">Return to Login</a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" alt="Logo" className="h-8 object-contain" />
            <div className="h-6 w-px bg-slate-200"></div>
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Registration Manager</h1>
          </div>
          <div className="flex items-center gap-4">
            <a href="/admin" className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider">← Dashboard</a>
            <button type="button" onClick={() => signOutAdmin()} className="text-xs font-bold text-red-600 uppercase tracking-wider">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">All Registrations</h2>
            <p className="text-slate-500 text-sm mt-1">
                This list includes <span className="text-red-600 font-bold">Incomplete</span> registrations (users who started but didn't finish).
                Deleting a record here will completely reset the user, allowing them to play again.
            </p>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Name</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">IP Address</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Registered At</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {registrations.map((reg) => {
                            const isCompleted = submissions.has(reg.id);
                            return (
                                <tr key={reg.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        {isCompleted ? (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                Completed
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 animate-pulse">
                                                Incomplete
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-slate-900 text-sm">{reg.fullName}</div>
                                        <div className="text-[10px] text-slate-400 font-mono truncate max-w-[150px]">{reg.id}</div>
                                    </td>
                                    <td className="px-6 py-4 text-xs font-mono text-slate-600">
                                        {reg.ip}
                                    </td>
                                    <td className="px-6 py-4 text-xs text-slate-600">
                                        {reg.registeredAt?.toDate().toLocaleString() || "—"}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button 
                                            onClick={() => handleDelete(reg)}
                                            disabled={deletingId === reg.id}
                                            className="text-red-500 hover:text-red-700 text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                                        >
                                            {deletingId === reg.id ? "Deleting..." : "Delete & Reset"}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {registrations.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm">No registrations found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      </main>
    </div>
  );
}