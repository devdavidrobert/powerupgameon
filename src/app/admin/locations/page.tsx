"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { LocationGeofenceMapLoader } from "@/features/locations/presentation/LocationGeofenceMapLoader";
import { useAuth } from "@/hooks/useAuth";
import { inventoryService, type InventoryRow } from "@/services/inventoryService";
import { locationService, type Location } from "@/services/locationService";

export default function LocationsAdminPage() {
  const { user, loading } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [focusLocationId, setFocusLocationId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [centerLat, setCenterLat] = useState(-1.286389);
  const [centerLng, setCenterLng] = useState(36.817223);
  const [radiusMeters, setRadiusMeters] = useState(500);
  const [enabled, setEnabled] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inventoryRows, setInventoryRows] = useState<InventoryRow[]>([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const [locs, invRows] = await Promise.allSettled([
      locationService.list(),
      inventoryService.list(),
    ]);
    if (locs.status === "fulfilled") {
      setLocations(locs.value);
    }
    if (invRows.status === "fulfilled") {
      setInventoryRows(invRows.value);
    } else {
      console.error(invRows.reason);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    refresh().catch(console.error);
  }, [user, refresh]);

  const handleCenterChange = useCallback((lat: number, lng: number) => {
    setFocusLocationId(null);
    setCenterLat(Number(lat.toFixed(6)));
    setCenterLng(Number(lng.toFixed(6)));
  }, []);

  const handleSave = async () => {
    if (!name.trim()) return;
    setError("");
    try {
      if (editingId) {
        await locationService.update(editingId, {
          name: name.trim(),
          centerLat,
          centerLng,
          radiusMeters,
          enabled,
        });
      } else {
        await locationService.create({
          name: name.trim(),
          centerLat,
          centerLng,
          radiusMeters,
          enabled,
        });
      }
      setName("");
      setFocusLocationId(null);
      setEditingId(null);
      setEnabled(true);
      await refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to save location.");
      }
    }
  };

  const startEdit = (loc: Location) => {
    setEditingId(loc.id);
    setFocusLocationId(loc.id);
    setName(loc.name);
    setCenterLat(loc.centerLat);
    setCenterLng(loc.centerLng);
    setRadiusMeters(loc.radiusMeters);
    setEnabled(loc.enabled ?? true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName("");
    setFocusLocationId(null);
    setEnabled(true);
    setCenterLat(-1.286389);
    setCenterLng(36.817223);
    setRadiusMeters(500);
  };

  const deleteLoc = async (loc: Location) => {
    const affected = inventoryRows.filter((r) => r.locationId === loc.id).length;
    const willPromote = locations.length <= 1;
    const impact =
      affected > 0
        ? `This will unassign ${affected} prize(s) that were linked to this location, making them unavailable for players to win at a specific zone.`
        : "This location has no prize inventory assigned to it.";
    const promoteNote = willPromote
      ? "\n\nSince this is the last location in the campaign, the unassigned prizes will automatically become available to all players across all locations (global / campaign-wide availability)."
      : "";
    if (
      !confirm(
        `Delete location "${loc.name}"?\n\n${impact}${promoteNote}\n\nThis action cannot be undone.`
      )
    ) {
      return;
    }
    setError("");
    try {
      const result = await locationService.delete(loc.id);
      const msg =
        `Location deleted. ${result.unassignedPrizes} prize(s) unassigned.` +
        (result.promotedToGlobal ? " They are now available campaign-wide." : "");
      alert(msg);
      await refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to delete location.");
      }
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
          <h1 className="text-2xl font-black uppercase tracking-tight">Geo Locations</h1>
          <CampaignSelector />
        </div>
        <Link href="/admin/campaign" className="text-sm text-blue-900 font-bold">
          ← Back to dashboard
        </Link>

        <div className="bg-white border border-slate-200 p-6 space-y-6">
          <h2 className="font-bold">{editingId ? "Edit geofence zone" : "Add geofence zone"}</h2>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2">{error}</p>
          )}

          <LocationGeofenceMapLoader
            centerLat={centerLat}
            centerLng={centerLng}
            radiusMeters={radiusMeters}
            onCenterChange={handleCenterChange}
            existingLocations={locations}
            focusLocationId={focusLocationId}
          />

          <input
            placeholder="Zone name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-200 px-3 py-2"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Latitude</span>
              <input
                type="number"
                step="any"
                value={centerLat}
                onChange={(e) => {
                  setFocusLocationId(null);
                  setCenterLat(Number(e.target.value));
                }}
                className="w-full border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Longitude</span>
              <input
                type="number"
                step="any"
                value={centerLng}
                onChange={(e) => {
                  setFocusLocationId(null);
                  setCenterLng(Number(e.target.value));
                }}
                className="w-full border border-slate-200 px-3 py-2"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-600">Radius (meters)</span>
              <input
                type="number"
                min={1}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full border border-slate-200 px-3 py-2"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-sm pt-1">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 accent-blue-900"
            />
            <span>Enabled — players can register and win prizes in this zone</span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="bg-blue-900 text-white font-bold py-2 px-4 uppercase text-xs tracking-wider disabled:opacity-50"
            >
              {editingId ? "Update location" : "Add location"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-sm font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700"
              >
                Cancel edit
              </button>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Saved zones ({locations.length})
          </div>
          <ul className="divide-y divide-slate-100">
            {locations.length === 0 ? (
              <li className="p-4 text-sm text-slate-500">No locations yet.</li>
            ) : (
              locations.map((location) => {
                const affectedCount = inventoryRows.filter((r) => r.locationId === location.id).length;
                const isFocused = focusLocationId === location.id;
                return (
                  <li key={location.id}>
                    <div
                      className={`flex items-start justify-between gap-3 p-4 transition hover:bg-slate-50 ${
                        isFocused ? "bg-amber-50" : ""
                      }`}
                    >
                      <div
                        onClick={() => setFocusLocationId(location.id)}
                        className="flex-1 cursor-pointer text-left text-sm"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") setFocusLocationId(location.id);
                        }}
                      >
                        <div className="font-bold flex items-center gap-2">
                          {location.name}
                          {!location.enabled && (
                            <span className="text-[10px] uppercase tracking-wider bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                              disabled
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 text-xs">
                          ({location.centerLat}, {location.centerLng}) · {location.radiusMeters}m radius
                          {affectedCount > 0 && ` · ${affectedCount} prize slot(s)`}
                        </div>
                      </div>
                      <div className="flex gap-3 text-xs font-bold uppercase tracking-wider shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEdit(location);
                          }}
                          className="text-blue-900 hover:text-blue-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteLoc(location);
                          }}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
