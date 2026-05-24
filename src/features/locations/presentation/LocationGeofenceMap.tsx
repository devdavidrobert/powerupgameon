"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { PlaceSearchResult } from "@/features/locations/domain/placeSearchResult";
import { LocationPlaceSearch } from "@/features/locations/presentation/LocationPlaceSearch";
import type { Location } from "@/services/locationService";
import "leaflet/dist/leaflet.css";

const draftPinIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: 22px;
    height: 22px;
    border: 3px solid #ffffff;
    border-radius: 9999px;
    background: #2563eb;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.35);
  "></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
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

function MapFlyTo({
  lat,
  lng,
  token,
  zoom = 16,
}: {
  lat: number;
  lng: number;
  token: number;
  zoom?: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (token === 0) return;
    map.flyTo([lat, lng], zoom, { duration: 0.75 });
  }, [lat, lng, token, zoom, map]);

  return null;
}

function MapInvalidateSize() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      map.invalidateSize();
    };

    const frame = requestAnimationFrame(invalidate);
    window.addEventListener("resize", invalidate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);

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
  const [flyToken, setFlyToken] = useState(0);

  const handlePlaceSelect = (place: PlaceSearchResult) => {
    onCenterChange(place.lat, place.lng);
    setFlyToken((value) => value + 1);
  };

  return (
    <div className="space-y-3">
      <LocationPlaceSearch onSelect={handlePlaceSelect} />
      <p className="text-xs text-slate-500">
        Search for a place, click the map, or drag the blue pin to set the zone center.
      </p>
      <div className="h-[420px] w-full overflow-hidden rounded border border-slate-200">
        <MapContainer
          center={draftPosition}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onPick={onCenterChange} />
          <MapInvalidateSize />
          <MapFlyTo lat={centerLat} lng={centerLng} token={flyToken} />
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
            icon={draftPinIcon}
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
