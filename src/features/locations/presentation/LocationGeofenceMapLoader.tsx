"use client";

import dynamic from "next/dynamic";
import type { LocationGeofenceMapProps } from "./LocationGeofenceMap";

const LocationGeofenceMap = dynamic(
  () => import("./LocationGeofenceMap").then((mod) => mod.LocationGeofenceMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] w-full animate-pulse rounded border border-slate-200 bg-slate-100" />
    ),
  }
);

export function LocationGeofenceMapLoader(props: LocationGeofenceMapProps) {
  return <LocationGeofenceMap {...props} />;
}
