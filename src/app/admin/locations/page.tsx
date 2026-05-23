"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { locationService, type Location } from "@/services/locationService";

export default function LocationsAdminPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [name, setName] = useState("");
  const [centerLat, setCenterLat] = useState(-1.286389);
  const [centerLng, setCenterLng] = useState(36.817223);
  const [radiusMeters, setRadiusMeters] = useState(500);

  const refresh = async () => {
    setLocations(await locationService.list());
  };

  useEffect(() => {
    refresh().catch(console.error);
  }, []);

  const handleCreate = async () => {
    await locationService.create({
      name,
      centerLat,
      centerLng,
      radiusMeters,
      enabled: true,
    });
    setName("");
    await refresh();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-black uppercase tracking-tight">Geo Locations</h1>
          <CampaignSelector />
        </div>
        <Link href="/admin/campaign" className="text-sm text-blue-900 font-bold">
          ← Back to dashboard
        </Link>

        <div className="bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold">Add geofence zone</h2>
          <input
            placeholder="Zone name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-200 px-3 py-2"
          />
          <div className="grid grid-cols-3 gap-4">
            <input
              type="number"
              step="any"
              value={centerLat}
              onChange={(e) => setCenterLat(Number(e.target.value))}
              className="border border-slate-200 px-3 py-2"
            />
            <input
              type="number"
              step="any"
              value={centerLng}
              onChange={(e) => setCenterLng(Number(e.target.value))}
              className="border border-slate-200 px-3 py-2"
            />
            <input
              type="number"
              value={radiusMeters}
              onChange={(e) => setRadiusMeters(Number(e.target.value))}
              className="border border-slate-200 px-3 py-2"
            />
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="bg-blue-900 text-white font-bold py-2 px-4 uppercase text-xs tracking-wider"
          >
            Add location
          </button>
        </div>

        <ul className="bg-white border border-slate-200 divide-y divide-slate-100">
          {locations.map((l) => (
            <li key={l.id} className="p-4 text-sm">
              <div className="font-bold">{l.name}</div>
              <div className="text-slate-500">
                ({l.centerLat}, {l.centerLng}) · {l.radiusMeters}m radius
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
