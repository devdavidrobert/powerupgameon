"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { signOutAdmin } from "@/lib/adminSession";
import { CampaignSelector } from "@/components/admin/CampaignSelector";

export default function AdminPage() {
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) router.replace("/login?from=/admin");
    });
    return unsub;
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Steam Energy"
              className="h-8 object-contain"
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
              Main Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <CampaignSelector />
            <button
            type="button"
            onClick={() => signOutAdmin()}
            className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider"
          >
            Logout
          </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-black text-slate-900 mb-8 uppercase tracking-tight">
          System Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <a
            href="/admin/campaigns"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-blue-900 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-blue-900 transition-colors">
              <svg
                className="w-6 h-6 text-blue-900 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-blue-900">
              Campaigns
            </h3>
            <p className="text-xs text-slate-500">Create and activate multi-event game campaigns.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-blue-900 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              Manage →
            </div>
          </a>

          <a
            href="/admin/settings"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-slate-800 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-6 group-hover:bg-slate-800 transition-colors">
              <svg
                className="w-6 h-6 text-slate-600 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-slate-800">
              Settings
            </h3>
            <p className="text-xs text-slate-500">Manage start time and game configuration.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-slate-800 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              Configure →
            </div>
          </a>

          <a
            href="/admin/registrations"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-purple-600 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-purple-600 transition-colors">
              <svg
                className="w-6 h-6 text-purple-700 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-purple-700">
              Registrations
            </h3>
            <p className="text-xs text-slate-500">View all attempts and delete incomplete records.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-purple-700 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              Fix Ghosts →
            </div>
          </a>

          <a
            href="/admin/questions"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-blue-900 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-blue-900 transition-colors">
              <svg
                className="w-6 h-6 text-blue-900 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-blue-900">
              Questions
            </h3>
            <p className="text-xs text-slate-500">Manage quiz content, options, and answers.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-blue-900 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              Manage →
            </div>
          </a>

          <a
            href="/admin/prizes"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-yellow-500 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-yellow-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-yellow-500 transition-colors">
              <svg
                className="w-6 h-6 text-yellow-600 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-yellow-600">
              Prizes
            </h3>
            <p className="text-xs text-slate-500">Configure wheel segments and probabilities.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-yellow-600 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              Manage →
            </div>
          </a>

          <a
            href="/admin/submissions"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-green-600 transition-all duration-300"
          >
            <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-green-600 transition-colors">
              <svg
                className="w-6 h-6 text-green-700 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-green-700">
              Submissions
            </h3>
            <p className="text-xs text-slate-500">View finished games and export data.</p>
            <div className="mt-6 flex items-center text-xs font-bold text-green-700 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
              View Records →
            </div>
          </a>

          <a
            href="/admin/locations"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-indigo-600 transition-all duration-300"
          >
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-indigo-700">
              Locations
            </h3>
            <p className="text-xs text-slate-500">Configure GPS geofence zones per campaign.</p>
          </a>

          <a
            href="/admin/inventory"
            className="group bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:border-orange-600 transition-all duration-300"
          >
            <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-orange-700">
              Inventory
            </h3>
            <p className="text-xs text-slate-500">Per-location prize stock and stagger visibility.</p>
          </a>
        </div>
      </main>
    </div>
  );
}
