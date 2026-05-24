"use client";

import { useEffect } from "react";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Location } from "@/services/locationService";
import "leaflet/dist/leaflet.css";

// Leaflet's default marker assets break under Next.js bundling unless paths are set explicitly.
const defaultMarkerIcon = L.icon({
  iconUrl: markerIcon.src,
  iconRetinaUrl: markerIcon2x.src,
  shadowUrl: markerShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export interface LocationGeofenceMapProps {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  onCenterChange: (lat: number, lng: number) => void;
  existingLocations?: Location[];
  focusLocationId?: string | null;
}

function MapClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapFocusSync({
  focusLocationId,
  existingLocations,
}: {
  focusLocationId?: string | null;
  existingLocations: Location[];
}) {
  const map = useMap();

  useEffect(() => {
    if (!focusLocationId) return;
    const location = existingLocations.find((item) => item.id === focusLocationId);
    if (!location) return;
    map.flyTo([location.centerLat, location.centerLng], 15, { duration: 0.75 });
  }, [focusLocationId, existingLocations, map]);

  return null;
}

export function LocationGeofenceMap({
  centerLat,
  centerLng,
  radiusMeters,
  onCenterChange,
  existingLocations = [],
  focusLocationId,
}: LocationGeofenceMapProps) {
  const draftPosition: [number, number] = [centerLat, centerLng];

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">
        Click the map or drag the blue pin to set the zone center. The circle shows the geofence radius.
      </p>
      <div className="h-[420px] w-full overflow-hidden rounded border border-slate-200">
        <MapContainer
          center={draftPosition}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onPick={onCenterChange} />
          <MapFocusSync
            focusLocationId={focusLocationId}
            existingLocations={existingLocations}
          />

          {existingLocations.map((location) => {
            const isFocused = location.id === focusLocationId;
            return (
              <Circle
                key={location.id}
                center={[location.centerLat, location.centerLng]}
                radius={location.radiusMeters}
                pathOptions={{
                  color: isFocused ? "#b45309" : "#64748b",
                  fillColor: isFocused ? "#f59e0b" : "#94a3b8",
                  fillOpacity: isFocused ? 0.25 : 0.12,
                  weight: isFocused ? 2 : 1,
                }}
              />
            );
          })}

          <Circle
            center={draftPosition}
            radius={radiusMeters}
            pathOptions={{
              color: "#1e3a8a",
              fillColor: "#2563eb",
              fillOpacity: 0.2,
              weight: 2,
            }}
          />

          <Marker
            position={draftPosition}
            draggable
            icon={defaultMarkerIcon}
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = event.target.getLatLng();
                onCenterChange(lat, lng);
              },
            }}
          />
        </MapContainer>
      </div>
    </div>
  );
}
