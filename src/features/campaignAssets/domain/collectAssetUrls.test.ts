import { describe, expect, it } from "vitest";
import { DEFAULT_BRAND_LOGO_URL } from "@/features/branding/domain/brandLogo";
import { collectCampaignAssetUrls } from "./collectAssetUrls";

describe("collectCampaignAssetUrls", () => {
  it("collects option, logo, and prize image URLs", () => {
    const urls = collectCampaignAssetUrls({
      questions: [
        {
          text: "Pick one",
          order: 1,
          options: [
            { label: "A", imageUrl: "https://cdn.example/a.png" },
            { label: "B", imageUrl: "https://cdn.example/b.png" },
          ],
        },
      ],
      brandLogos: [{ url: "https://cdn.example/logo.png", sortOrder: 0 }],
      prizes: [{ id: "p1", name: "Hat", order: 1, imageUrl: "https://cdn.example/hat.png" }],
    });

    expect(urls).toEqual([
      "https://cdn.example/a.png",
      "https://cdn.example/b.png",
      "https://cdn.example/logo.png",
      "https://cdn.example/hat.png",
    ]);
  });

  it("deduplicates and ignores blank URLs", () => {
    const urls = collectCampaignAssetUrls({
      brandLogos: [
        { url: DEFAULT_BRAND_LOGO_URL, sortOrder: 0 },
        { url: ` ${DEFAULT_BRAND_LOGO_URL} `, sortOrder: 1 },
        { url: "  ", sortOrder: 2 },
      ],
    });

    expect(urls).toEqual([DEFAULT_BRAND_LOGO_URL]);
  });
});
