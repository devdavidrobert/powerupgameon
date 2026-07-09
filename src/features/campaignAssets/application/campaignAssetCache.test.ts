import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearCampaignAssetCache,
  getLocalAssetUrl,
  isAssetCached,
  prefetchAssetUrl,
  prefetchAssetUrls,
} from "./campaignAssetCache";

describe("campaignAssetCache", () => {
  beforeEach(() => {
    clearCampaignAssetCache();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["image"], { type: "image/png" }),
      }))
    );
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:local-image"),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    clearCampaignAssetCache();
    vi.unstubAllGlobals();
  });

  it("returns undefined before prefetch completes", () => {
    expect(getLocalAssetUrl("https://cdn.example/a.png")).toBeUndefined();
  });

  it("stores and resolves blob URLs after prefetch", async () => {
    const localUrl = await prefetchAssetUrl("https://cdn.example/a.png");
    expect(localUrl).toBe("blob:local-image");
    expect(isAssetCached("https://cdn.example/a.png")).toBe(true);
    expect(getLocalAssetUrl("https://cdn.example/a.png")).toBe("blob:local-image");
  });

  it("deduplicates concurrent prefetches", async () => {
    const fetchMock = vi.mocked(fetch);
    await Promise.all([
      prefetchAssetUrl("https://cdn.example/a.png"),
      prefetchAssetUrl("https://cdn.example/a.png"),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("prefetches multiple unique URLs", async () => {
    await prefetchAssetUrls([
      "https://cdn.example/a.png",
      "https://cdn.example/b.png",
      "https://cdn.example/a.png",
    ]);
    expect(isAssetCached("https://cdn.example/a.png")).toBe(true);
    expect(isAssetCached("https://cdn.example/b.png")).toBe(true);
  });

  it("returns data URIs immediately without fetching", async () => {
    const dataUri = "data:image/png;base64,iVBORw0KGgo=";
    const fetchMock = vi.mocked(fetch);
    expect(isAssetCached(dataUri)).toBe(true);
    expect(getLocalAssetUrl(dataUri)).toBe(dataUri);
    await expect(prefetchAssetUrl(dataUri)).resolves.toBe(dataUri);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
