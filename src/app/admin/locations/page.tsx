"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { LocationGeofenceMapLoader } from "@/features/locations/presentation/LocationGeofenceMapLoader";
import { useAuth } from "@/hooks/useAuth";
import { locationService, type Location } from "@/services/locationService";

export default function LocationsAdminPage() {
  const { user, loading } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [focusLocationId, setFocusLocationId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [centerLat, setCenterLat] = useState(-1.286389);
  const [centerLng, setCenterLng] = useState(36.817223);
  const [radiusMeters, setRadiusMeters] = useState(500);

  const refresh = useCallback(async () => {
    setLocations(await locationService.list());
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

  const handleCreate = async () => {
    if (!name.trim()) return;
    await locationService.create({
      name: name.trim(),
      centerLat,
      centerLng,
      radiusMeters,
      enabled: true,
    });
    setName("");
    setFocusLocationId(null);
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
          <h1 className="text-2xl font-black uppercase tracking-tight">Geo Locations</h1>
          <CampaignSelector />
        </div>
        <Link href="/admin/campaign" className="text-sm text-blue-900 font-bold">
          ← Back to dashboard
        </Link>

        <div className="bg-white border border-slate-200 p-6 space-y-6">
          <h2 className="font-bold">Add geofence zone</h2>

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

          <button
            type="button"
            onClick={handleCreate}
            disabled={!name.trim()}
            className="bg-blue-900 text-white font-bold py-2 px-4 uppercase text-xs tracking-wider disabled:opacity-50"
          >
            Add location
          </button>
        </div>

        <div className="bg-white border border-slate-200">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Saved zones ({locations.length})
          </div>
          <ul className="divide-y divide-slate-100">
            {locations.length === 0 ? (
              <li className="p-4 text-sm text-slate-500">No locations yet.</li>
            ) : (
              locations.map((location) => (
                <li key={location.id}>
                  <button
                    type="button"
                    onClick={() => setFocusLocationId(location.id)}
                    className={`w-full p-4 text-left text-sm transition hover:bg-slate-50 ${
                      focusLocationId === location.id ? "bg-amber-50" : ""
                    }`}
                  >
                    <div className="font-bold">{location.name}</div>
                    <div className="text-slate-500">
                      ({location.centerLat}, {location.centerLng}) · {location.radiusMeters}m radius
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
