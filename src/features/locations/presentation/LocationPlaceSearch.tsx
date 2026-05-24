"use client";

import { useEffect, useRef, useState } from "react";
import { searchPlaces } from "@/features/locations/application/placeSearchService";
import type { PlaceSearchResult } from "@/features/locations/domain/placeSearchResult";

interface LocationPlaceSearchProps {
  onSelect: (place: PlaceSearchResult) => void;
}

export function LocationPlaceSearch({ onSelect }: LocationPlaceSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setResults([]);
      setError("");
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setError("");

    const timer = window.setTimeout(() => {
      searchPlaces(trimmed)
        .then((items) => {
          setResults(items);
          setIsOpen(true);
          if (items.length === 0) {
            setError("No places found. Try a more specific search.");
          }
        })
        .catch((err: unknown) => {
          setResults([]);
          setError(err instanceof Error ? err.message : "Search failed.");
        })
        .finally(() => {
          setIsSearching(false);
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (place: PlaceSearchResult) => {
    onSelect(place);
    setQuery(place.label);
    setIsOpen(false);
    setResults([]);
    setError("");
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-600">Search for a place</span>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder="e.g. Westlands Mall, Nairobi"
          className="w-full border border-slate-200 px-3 py-2"
          autoComplete="off"
        />
      </label>

      {(isSearching || error) && (
        <p className={`mt-1 text-xs ${error ? "text-red-600" : "text-slate-500"}`}>
          {isSearching ? "Searching..." : error}
        </p>
      )}

      {isOpen && results.length > 0 && (
        <ul className="absolute z-[1000] mt-1 max-h-56 w-full overflow-y-auto rounded border border-slate-200 bg-white shadow-lg">
          {results.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => handleSelect(place)}
                className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                {place.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
