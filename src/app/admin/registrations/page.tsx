"use client";

import { useState, useEffect, useCallback } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { useAdminLiveEvents } from "@/features/admin/application/useAdminLiveEvents";
import type { AdminLiveEvent } from "@/features/admin/domain/adminLiveEvent";
import { mergeLiveListById } from "@/features/admin/domain/mergeLiveListById";
import {
  deleteRegistration,
  fetchRegistrationsAdminPage,
  type AdminRegistrationRow,
} from "@/services/adminRegistrationsApi";

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<AdminRegistrationRow[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  const loadPage = useCallback(async (cursor: string | null, append: boolean) => {
    setListLoading(true);
    try {
      const res = await fetchRegistrationsAdminPage(50, cursor);
      setRegistrations((prev) => (append ? [...prev, ...res.data] : res.data));
      setNextCursor(res.nextCursor);
      setHasMore(res.hasMore);
    } catch (e) {
      console.error(e);
      alert("Failed to load registrations.");
    } finally {
      setListLoading(false);
    }
  }, []);

  const refreshLive = useCallback((event: AdminLiveEvent) => {
    if (event.topic === "registrations") {
      if (event.change === "removed") {
        setRegistrations((prev) => prev.filter((row) => row.id !== event.id));
        return;
      }
      if (event.row) {
        setRegistrations((prev) => mergeLiveListById(prev, [event.row!]));
      }
      return;
    }

    if (event.topic === "submissions" && event.change !== "removed") {
      setRegistrations((prev) =>
        prev.map((row) =>
          row.id === event.id ? { ...row, status: "completed" as const } : row
        )
      );
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadPage(null, false);
  }, [user, loadPage]);

  useAdminLiveEvents(refreshLive, Boolean(user), ["registrations", "submissions"]);

  const handleDelete = async (reg: AdminRegistrationRow) => {
    if (
      !confirm(
        `Delete registration for "${reg.fullName}"?\n\nThis will delete:\n1. Their submission (if any)\n2. Their session record\n3. Their registration\n4. Release inventory for any prize they won\n\nThey can play again after deletion.`
      )
    )
      return;

    setDeletingId(reg.id);
    try {
      await deleteRegistration(reg.id);
      setRegistrations((prev) => prev.filter((r) => r.id !== reg.id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      alert("Error deleting: " + msg);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
        <p className="text-slate-500 font-bold uppercase tracking-widest">Access Denied</p>
        <a href="/admin/campaign" className="text-blue-900 underline font-bold">
          Return to Login
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Logo"
              className="h-8 object-contain"
            />
            <div className="h-6 w-px bg-slate-200" />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Registration Manager</h1>
          </div>
          <div className="flex items-center gap-4">
            <a href="/admin/campaign" className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider">
              ← Dashboard
            </a>
            <button
              type="button"
              onClick={() => signOutAdmin()}
              className="text-xs font-bold text-red-600 uppercase tracking-wider"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">All Registrations</h2>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-green-700 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" aria-hidden />
              Live
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Updates instantly when players register or submit. Deleting resets the player via the server.
          </p>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Name</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Geo Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Location ID</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">IP Address</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Registered At</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => {
                  const isCompleted = reg.status === "completed";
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
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                            {reg.geoStatus || "unknown"}
                          </span>
                          {reg.ipGeoStatus ? (
                            <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700 uppercase tracking-wider">
                              IP {reg.ipGeoStatus}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-500">
                        {reg.locationId || "—"}
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-600">{reg.ip}</td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {reg.registeredAt ? new Date(reg.registeredAt).toLocaleString() : "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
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
                {registrations.length === 0 && !listLoading && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-sm">
                      No registrations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {hasMore && nextCursor && (
            <div className="p-4 border-t border-slate-100 text-center">
              <button
                type="button"
                disabled={listLoading}
                onClick={() => loadPage(nextCursor, true)}
                className="text-sm font-bold text-blue-900 uppercase tracking-wider disabled:opacity-50"
              >
                {listLoading ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
