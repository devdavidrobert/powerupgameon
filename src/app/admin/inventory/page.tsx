"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { useAuth } from "@/hooks/useAuth";
import {
  CAMPAIGN_WIDE_LOCATION_ID,
  inventoryService,
  type InventoryRow,
} from "@/services/inventoryService";
import { prizeService } from "@/services/prizeService";
import { locationService, type Location } from "@/services/locationService";

function slotKey(row: Pick<InventoryRow, "locationId" | "prizeId">) {
  return `${row.locationId}-${row.prizeId}`;
}

export default function InventoryAdminPage() {
  const { user, loading } = useAuth();
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [prizes, setPrizes] = useState<{ id: string; name: string }[]>([]);
  const [locationId, setLocationId] = useState("");
  const [prizeId, setPrizeId] = useState("");
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState(0);
  const [rowSaving, setRowSaving] = useState<string | null>(null);
  const [rowDeleting, setRowDeleting] = useState<string | null>(null);

  const canSave = Boolean(prizeId && prizes.length > 0);

  const refresh = useCallback(async () => {
    const [invResult, locResult, prizeResult] = await Promise.allSettled([
      inventoryService.list(),
      locationService.list(),
      prizeService.getAllAdmin(),
    ]);

    if (invResult.status === "fulfilled") {
      setRows(invResult.value);
    } else {
      console.error(invResult.reason);
      setError(
        invResult.reason instanceof Error
          ? invResult.reason.message
          : "Failed to load inventory."
      );
    }

    if (locResult.status === "fulfilled") {
      setLocations(locResult.value);
      setLocationId(
        (prev) =>
          prev ||
          locResult.value.find((l) => l.id)?.id ||
          CAMPAIGN_WIDE_LOCATION_ID
      );
    } else {
      console.error(locResult.reason);
    }

    if (prizeResult.status === "fulfilled") {
      const prizeList = prizeResult.value;
      setPrizes(prizeList.map((p) => ({ id: p.id, name: p.name })));
      setPrizeId((prev) => prev || prizeList.find((p) => p.id)?.id || "");
    } else {
      console.error(prizeResult.reason);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    refresh().catch(console.error);
  }, [user, refresh]);

  useEffect(() => {
    const slot = rows.find(
      (r) => r.locationId === locationId && r.prizeId === prizeId
    );
    setTotalQuantity(slot?.totalQuantity ?? 0);
  }, [locationId, prizeId, rows]);

  const handleSave = async () => {
    if (!canSave) {
      setError("Select a prize before saving inventory.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload =
        locationId === CAMPAIGN_WIDE_LOCATION_ID
          ? { prizeId, totalQuantity }
          : { locationId, prizeId, totalQuantity };
      await inventoryService.upsert(payload);
      await refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to save inventory slot.");
      }
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (row: InventoryRow) => {
    setEditingKey(slotKey(row));
    setEditQuantity(row.totalQuantity);
    setError("");
  };

  const cancelEdit = () => {
    setEditingKey(null);
  };

  const saveRow = async (row: InventoryRow) => {
    const key = slotKey(row);
    setRowSaving(key);
    setError("");
    try {
      await inventoryService.upsert({
        locationId: row.locationId,
        prizeId: row.prizeId,
        totalQuantity: editQuantity,
      });
      setEditingKey(null);
      await refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to update inventory slot.");
      }
    } finally {
      setRowSaving(null);
    }
  };

  const deleteRow = async (row: InventoryRow) => {
    const key = slotKey(row);
    const message =
      row.awardedCount > 0
        ? `Delete inventory for ${row.prizeName} at ${row.locationName}? ${row.awardedCount} prize(s) have already been awarded at this location.`
        : `Delete inventory for ${row.prizeName} at ${row.locationName}?`;

    if (!window.confirm(message)) return;

    setRowDeleting(key);
    setError("");
    try {
      const removePayload =
        row.locationId === CAMPAIGN_WIDE_LOCATION_ID
          ? { prizeId: row.prizeId }
          : { locationId: row.locationId, prizeId: row.prizeId };
      await inventoryService.remove(removePayload);
      if (editingKey === key) setEditingKey(null);
      await refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to delete inventory slot.");
      }
    } finally {
      setRowDeleting(null);
    }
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
          <p className="text-sm text-slate-500">
            Add inventory for a prize at a venue, or use campaign-wide stock when this campaign has
            no geo locations.
          </p>
          {prizes.length === 0 && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2">
              Add at least one prize before configuring inventory.
            </p>
          )}
          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2">{error}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="border border-slate-200 px-3 py-2"
              aria-label="Location scope"
            >
              <option value={CAMPAIGN_WIDE_LOCATION_ID}>Campaign-wide (no location)</option>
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
              disabled={prizes.length === 0}
            >
              {prizes.length === 0 ? (
                <option value="">No prizes</option>
              ) : (
                prizes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
            <input
              type="number"
              min={0}
              value={totalQuantity}
              onChange={(e) => setTotalQuantity(Number(e.target.value))}
              className="border border-slate-200 px-3 py-2"
              aria-label="Total quantity"
            />
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave || saving}
              className="bg-blue-900 text-white font-bold py-2 px-4 uppercase text-xs tracking-wider disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save slot"}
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
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    No inventory slots configured yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const key = slotKey(r);
                  const isEditing = editingKey === key;
                  const isSaving = rowSaving === key;
                  const isDeleting = rowDeleting === key;

                  return (
                    <tr key={key} className="border-b border-slate-100">
                      <td className="p-3">{r.locationName}</td>
                      <td className="p-3">{r.prizeName}</td>
                      <td className="p-3">
                        {isEditing ? (
                          <input
                            type="number"
                            min={r.awardedCount}
                            value={editQuantity}
                            onChange={(e) => setEditQuantity(Number(e.target.value))}
                            className="border border-slate-200 px-2 py-1 w-24"
                            aria-label={`Total quantity for ${r.prizeName}`}
                          />
                        ) : (
                          r.totalQuantity
                        )}
                      </td>
                      <td className="p-3">{r.awardedCount}</td>
                      <td className="p-3">{r.releasableNow}</td>
                      <td className="p-3 font-bold">{r.remaining}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveRow(r)}
                                disabled={isSaving || isDeleting}
                                className="text-xs font-bold uppercase tracking-wider text-green-700 hover:text-green-900 disabled:opacity-50"
                              >
                                {isSaving ? "Saving..." : "Save"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={isSaving || isDeleting}
                                className="text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(r)}
                                disabled={Boolean(rowSaving || rowDeleting)}
                                className="text-xs font-bold uppercase tracking-wider text-blue-900 hover:text-blue-700 disabled:opacity-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteRow(r)}
                                disabled={Boolean(rowSaving || rowDeleting)}
                                className="text-xs font-bold uppercase tracking-wider text-red-600 hover:text-red-800 disabled:opacity-50"
                              >
                                {isDeleting ? "Deleting..." : "Delete"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
