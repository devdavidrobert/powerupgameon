"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { useAuth } from "@/hooks/useAuth";
import { inventoryService, type InventoryRow } from "@/services/inventoryService";
import { prizeService } from "@/services/prizeService";
import { locationService, type Location } from "@/services/locationService";

export default function InventoryAdminPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [prizes, setPrizes] = useState<{ id: string; name: string }[]>([]);
  const [locationId, setLocationId] = useState("");
  const [prizeId, setPrizeId] = useState("");
  const [totalQuantity, setTotalQuantity] = useState(5);

  const refresh = useCallback(async () => {
    const [inv, locs, prizeList] = await Promise.all([
      inventoryService.list(),
      locationService.list(),
      prizeService.getAllAdmin(),
    ]);
    setRows(inv);
    setLocations(locs);
    setPrizes(prizeList.map((p) => ({ id: p.id, name: p.name })));
    setLocationId((prev) => prev || locs[0]?.id || "");
    setPrizeId((prev) => prev || prizeList[0]?.id || "");
  }, []);

  useEffect(() => {
    if (!user) return;
    refresh().catch(console.error);
  }, [user, refresh]);

  const handleSave = async () => {
    await inventoryService.upsert({ locationId, prizeId, totalQuantity });
    await refresh();
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  }
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        Access Denied —{" "}
        <Link href="/admin/campaign" className="underline">
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-black uppercase tracking-tight">Prize Inventory</h1>
          <CampaignSelector />
        </div>
        <Link href="/admin/campaign" className="text-sm text-blue-900 font-bold">
          ← Back to dashboard
        </Link>

        <div className="bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold text-slate-800">Configure slot</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="border border-slate-200 px-3 py-2"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={prizeId}
              onChange={(e) => setPrizeId(e.target.value)}
              className="border border-slate-200 px-3 py-2"
            >
              {prizes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={totalQuantity}
              onChange={(e) => setTotalQuantity(Number(e.target.value))}
              className="border border-slate-200 px-3 py-2"
            />
            <button
              type="button"
              onClick={handleSave}
              className="bg-blue-900 text-white font-bold py-2 px-4 uppercase text-xs tracking-wider"
            >
              Save slot
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="p-3">Location</th>
                <th className="p-3">Prize</th>
                <th className="p-3">Total</th>
                <th className="p-3">Awarded</th>
                <th className="p-3">Releasable now</th>
                <th className="p-3">Remaining</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.locationId}-${r.prizeId}`} className="border-b border-slate-100">
                  <td className="p-3">{r.locationName}</td>
                  <td className="p-3">{r.prizeName}</td>
                  <td className="p-3">{r.totalQuantity}</td>
                  <td className="p-3">{r.awardedCount}</td>
                  <td className="p-3">{r.releasableNow}</td>
                  <td className="p-3 font-bold">{r.remaining}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
