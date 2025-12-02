// src/hooks/usePrizes.ts
import { useState, useEffect } from "react";
import { prizeService } from "@/services/prizeService";
import type { Prize } from "@/types";

export function usePrizes() {
  const [prizes, setPrizes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = prizeService.subscribe((data) => {
      const names = data.sort((a, b) => a.order - b.order).map(p => p.name);
      setPrizes(names.length > 0 ? names : ["Steam 500ml", "Nothing", "Steam 1L", "Nothing"]);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return { prizes, loading };
}