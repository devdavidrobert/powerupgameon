"use client";

import { useEffect, useState } from "react";
import { isAssetRef } from "../domain/assetRef";
import { resolveImageSrc } from "./resolveImageSrc";

/** Resolves `asset://` refs to data URIs for admin previews; passes through other srcs. */
export function useResolvedImageSrc(
  src: string | null | undefined,
  options?: { admin?: boolean }
): string | undefined {
  const [resolved, setResolved] = useState<string | undefined>(() => {
    const trimmed = src?.trim();
    if (!trimmed) return undefined;
    if (isAssetRef(trimmed)) return undefined;
    return trimmed;
  });

  useEffect(() => {
    const trimmed = src?.trim();
    if (!trimmed) {
      setResolved(undefined);
      return;
    }

    if (!isAssetRef(trimmed)) {
      setResolved(trimmed);
      return;
    }

    // Clear previous non-asset / stale URL before fetching the asset.
    setResolved(undefined);

    let cancelled = false;
    void resolveImageSrc(trimmed, { admin: options?.admin }).then((url) => {
      if (!cancelled) setResolved(url ?? undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [src, options?.admin]);

  return resolved;
}
