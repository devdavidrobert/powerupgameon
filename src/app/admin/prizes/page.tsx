"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth } from "@/lib/firebase";
import { ApiError } from "@/lib/apiClient";
import { prizeService } from "@/services/prizeService";
import PrizeImageUpload from "@/features/prizes/presentation/PrizeImageUpload";
import type { Prize } from "@/types/prize";

export default function PrizesPage() {
  const [user, setUser] = useState<unknown>(null);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const dragListRef = useRef<Prize[] | null>(null);

  const [newPrizeName, setNewPrizeName] = useState("");
  const [newIsRealPrize, setNewIsRealPrize] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIsRealPrize, setEditIsRealPrize] = useState(true);

  const loadPrizes = useCallback(async () => {
    try {
      const list = await prizeService.getAllAdmin();
      setPrizes(
        list
          .map((p) => ({
            ...p,
            isRealPrize: p.isRealPrize ?? true,
          }))
          .sort((a, b) => a.order - b.order)
      );
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadPrizes();
  }, [user, loadPrizes]);

  const addPrize = async () => {
    if (!newPrizeName.trim()) return;
    await prizeService.create({
      name: newPrizeName.trim(),
      order: prizes.length + 1,
      isRealPrize: newIsRealPrize,
    });
    setNewPrizeName("");
    setNewIsRealPrize(true);
    await loadPrizes();
  };

  const startEdit = (prize: Prize) => {
    setEditingId(prize.id);
    setEditName(prize.name);
    setEditIsRealPrize(prize.isRealPrize ?? true);
  };

  const saveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    await prizeService.update(editingId, {
      name: editName.trim(),
      isRealPrize: editIsRealPrize,
    });
    setEditingId(null);
    await loadPrizes();
  };

  const updatePrizeImage = async (prizeId: string, imageUrl: string | null) => {
    await prizeService.update(prizeId, { imageUrl });
    await loadPrizes();
  };

  const deletePrize = async (id: string) => {
    if (!confirm("Delete this prize permanently?")) return;
    try {
      await prizeService.delete(id);
      await loadPrizes();
    } catch (err) {
      if (err instanceof ApiError && err.code === "NO_CONSOLATION_PRIZES") {
        alert(err.message);
        return;
      }
      alert("Failed to delete prize.");
    }
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
    dragListRef.current = [...prizes];
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index || !dragListRef.current) return;

    const next = [...dragListRef.current];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(index, 0, moved);
    dragListRef.current = next;
    setPrizes(next);
    setDragIndex(index);
  };

  const handleDragEnd = async () => {
    const ordered = dragListRef.current ?? prizes;
    dragListRef.current = null;
    setDragIndex(null);
    setReordering(true);
    try {
      await prizeService.reorder(ordered.map((p) => p.id));
      await loadPrizes();
    } catch {
      alert("Failed to save prize order.");
      await loadPrizes();
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  }
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        Access Denied —{" "}
        <a href="/admin/campaign" className="underline">
          Login
        </a>
      </div>
    );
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
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Prizes & Wheel</h1>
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

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 p-8 mb-10 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 uppercase mb-6">Add New Prize</h2>
          <div className="space-y-5">
            <input
              value={newPrizeName}
              onChange={(e) => setNewPrizeName(e.target.value)}
              placeholder="e.g. Try Again Next Time"
              className="w-full px-4 py-3 border border-slate-300 focus:border-blue-900 outline-none"
              onKeyDown={(e) => e.key === "Enter" && void addPrize()}
            />

            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-slate-700">Real Prize?</span>
              <button
                type="button"
                onClick={() => setNewIsRealPrize(!newIsRealPrize)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  newIsRealPrize ? "bg-green-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    newIsRealPrize ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <span className={`text-sm font-bold ${newIsRealPrize ? "text-green-600" : "text-orange-600"}`}>
                {newIsRealPrize ? "Yes – User wins this!" : "No – Just a message"}
              </span>
            </div>

            <button
              onClick={() => void addPrize()}
              className="px-8 py-3 bg-blue-900 text-white font-bold uppercase tracking-wider hover:bg-blue-800"
            >
              Add Prize
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              Current Wheel Segments ({prizes.length})
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {reordering ? "Saving order..." : "Drag to reorder"}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prizes.map((p, i) => (
              <div
                key={p.id}
                draggable={editingId !== p.id && !reordering}
                onDragStart={() => handleDragStart(i)}
                onDragOver={(e) => handleDragOver(e, i)}
                onDragEnd={() => void handleDragEnd()}
                className={`bg-white border border-slate-200 p-6 hover:shadow-md transition cursor-grab active:cursor-grabbing ${
                  dragIndex === i ? "opacity-60 ring-2 ring-blue-900 ring-offset-2" : ""
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-300 select-none" title="Drag to reorder">
                      ⠿
                    </span>
                    <span className="text-3xl font-black text-slate-200">{i + 1}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.isRealPrize ? (
                      <span className="inline-flex items-center px-3 py-1 text-xs font-bold text-green-800 bg-green-100 rounded-full">
                        Real Prize
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 text-xs font-bold text-orange-800 bg-orange-100 rounded-full">
                        Consolation
                      </span>
                    )}
                  </div>
                </div>

                {editingId === p.id ? (
                  <div className="space-y-5">
                    <PrizeImageUpload
                      prizeId={p.id}
                      imageUrl={p.imageUrl}
                      prizeName={p.name}
                      onUploaded={(imageUrl) => void updatePrizeImage(p.id, imageUrl)}
                    />

                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 font-medium"
                      onKeyDown={(e) => e.key === "Enter" && void saveEdit()}
                    />

                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium text-slate-700">Real Prize?</span>
                      <button
                        type="button"
                        onClick={() => setEditIsRealPrize(!editIsRealPrize)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          editIsRealPrize ? "bg-green-600" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            editIsRealPrize ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => void saveEdit()}
                        className="flex-1 bg-green-600 text-white py-2 text-xs font-bold uppercase"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="flex-1 bg-slate-200 text-slate-700 py-2 text-xs font-bold uppercase"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <PrizeImageUpload
                      prizeId={p.id}
                      imageUrl={p.imageUrl}
                      prizeName={p.name}
                      onUploaded={(imageUrl) => void updatePrizeImage(p.id, imageUrl)}
                    />
                    <p className="text-xl font-bold text-slate-900 mt-4">{p.name}</p>
                    <div className="flex gap-3 mt-6">
                      <button onClick={() => startEdit(p)} className="text-blue-600 hover:text-blue-800 text-sm font-bold">
                        Edit
                      </button>
                      <button
                        onClick={() => void deletePrize(p.id)}
                        className="text-red-500 hover:text-red-700 text-sm font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
