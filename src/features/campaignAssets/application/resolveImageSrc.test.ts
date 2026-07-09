import { afterEach, describe, expect, it, vi } from "vitest";
import { clearResolvedImageCache, resolveImageSrc } from "./resolveImageSrc";

const getMock = vi.fn();

vi.mock("@/lib/apiClient", () => ({
  api: {
    get: (...args: unknown[]) => getMock(...args),
  },
}));

vi.mock("@/lib/campaign", () => ({
  adminCampaignApiPath: (path: string) => `/admin/api/campaigns/demo${path}`,
  campaignApiPath: (path: string, slug?: string) =>
    `/api/campaigns/${slug ?? "demo"}${path}`,
}));

describe("resolveImageSrc", () => {
  afterEach(() => {
    clearResolvedImageCache();
    getMock.mockReset();
  });

  it("passes through non-asset URLs without fetching", async () => {
    await expect(resolveImageSrc("https://cdn.example/a.png")).resolves.toBe(
      "https://cdn.example/a.png"
    );
    expect(getMock).not.toHaveBeenCalled();
  });

  it("caches separately for different admin/campaignSlug options", async () => {
    getMock
      .mockResolvedValueOnce({ data: { url: "data:image/png;base64,admin" } })
      .mockResolvedValueOnce({ data: { url: "data:image/png;base64,public" } });

    const adminUrl = await resolveImageSrc("asset://abc", { admin: true });
    const publicUrl = await resolveImageSrc("asset://abc", {
      admin: false,
      campaignSlug: "summer",
    });

    expect(adminUrl).toBe("data:image/png;base64,admin");
    expect(publicUrl).toBe("data:image/png;base64,public");
    expect(getMock).toHaveBeenCalledTimes(2);
    expect(getMock.mock.calls[0][0]).toContain("/admin/api/campaigns/demo/image-assets/abc");
    expect(getMock.mock.calls[0][1]).toBe(true);
    expect(getMock.mock.calls[1][0]).toContain("/api/campaigns/summer/image-assets/abc");
    expect(getMock.mock.calls[1][1]).toBe(false);
  });

  it("reuses cache for identical src and options", async () => {
    getMock.mockResolvedValue({ data: { url: "data:image/png;base64,x" } });

    await resolveImageSrc("asset://abc", { admin: true });
    await resolveImageSrc("asset://abc", { admin: true });

    expect(getMock).toHaveBeenCalledTimes(1);
  });
});
