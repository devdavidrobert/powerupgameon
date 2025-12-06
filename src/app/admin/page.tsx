// src/app/admin/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return unsub;
  }, []);

  // Auth Function
  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      alert("Login failed: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGIN VIEW ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-white p-8 md:p-12 border border-slate-200 shadow-sm">
          <div className="text-center mb-10">
            <img 
                src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
                alt="Steam Energy" 
                className="h-16 mx-auto mb-6 object-contain" 
            />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100 pb-4">
              Administrator Portal
            </h1>
          </div>
          
          <form onSubmit={login} className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</label>
                <input 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    placeholder="admin@steamenergy.com" 
                    className="w-full bg-slate-50 border border-slate-200 p-4 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400" 
                    required 
                />
            </div>
            
            <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Password</label>
                <input 
                    type="password" 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    placeholder="••••••••" 
                    className="w-full bg-slate-50 border border-slate-200 p-4 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400" 
                    required 
                />
            </div>

            <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-blue-900 text-white py-4 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Authenticating..." : "Login"}
            </button>
          </form>
          
          <p className="mt-8 text-center text-xs text-slate-400">
            Protected Area. Authorized Personnel Only.
          </p>
        </div>
      </div>
    );
  }

  // --- MAIN DASHBOARD VIEW ---
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img 
                src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
                alt="Steam Energy" 
                className="h-8 object-contain" 
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
                Main Dashboard
            </h1>
          </div>
          
          <button 
                onClick={() => signOut(auth)} 
                className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider"
            >
                Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-black text-slate-900 mb-8 uppercase tracking-tight">System Modules</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Settings Module (NEW) */}
            <a href="/admin/settings" className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-slate-800 transition-all duration-300">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-6 group-hover:bg-slate-800 transition-colors">
                    <svg className="w-6 h-6 text-slate-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-slate-800">Settings</h3>
                <p className="text-xs text-slate-500">Manage start time and game configuration.</p>
                <div className="mt-6 flex items-center text-xs font-bold text-slate-800 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    Configure →
                </div>
            </a>

            {/* Registrations Module */}
            <a href="/admin/registrations" className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-purple-600 transition-all duration-300">
                <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-purple-600 transition-colors">
                    <svg className="w-6 h-6 text-purple-700 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-purple-700">Registrations</h3>
                <p className="text-xs text-slate-500">View all attempts and delete incomplete records.</p>
                <div className="mt-6 flex items-center text-xs font-bold text-purple-700 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    Fix Ghosts →
                </div>
            </a>

            {/* Questions Module */}
            <a href="/admin/questions" className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-blue-900 transition-all duration-300">
                <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-blue-900 transition-colors">
                    <svg className="w-6 h-6 text-blue-900 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-blue-900">Questions</h3>
                <p className="text-xs text-slate-500">Manage quiz content, options, and answers.</p>
                <div className="mt-6 flex items-center text-xs font-bold text-blue-900 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    Manage →
                </div>
            </a>

            {/* Prizes Module */}
            <a href="/admin/prizes" className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-yellow-500 transition-all duration-300">
                <div className="w-12 h-12 bg-yellow-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-yellow-500 transition-colors">
                    <svg className="w-6 h-6 text-yellow-600 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-yellow-600">Prizes</h3>
                <p className="text-xs text-slate-500">Configure wheel segments and probabilities.</p>
                <div className="mt-6 flex items-center text-xs font-bold text-yellow-600 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    Manage →
                </div>
            </a>

            {/* Submissions Module */}
            <a href="/admin/submissions" className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-green-600 transition-all duration-300">
                <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-green-600 transition-colors">
                    <svg className="w-6 h-6 text-green-700 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-green-700">Submissions</h3>
                <p className="text-xs text-slate-500">View finished games and export data.</p>
                <div className="mt-6 flex items-center text-xs font-bold text-green-700 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                    View Records →
                </div>
            </a>

        </div>
      </main>
    </div>
  );
}