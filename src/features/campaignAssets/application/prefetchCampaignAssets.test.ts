import { beforeEach, describe, expect, it, vi } from "vitest";
import { prefetchCampaignAssets } from "./prefetchCampaignAssets";

const prefetchAssetUrls = vi.fn(async () => {});
const getPublic = vi.fn();
const getAllQuestions = vi.fn();
const apiGet = vi.fn();

vi.mock("./campaignAssetCache", () => ({
  prefetchAssetUrls: (...args: unknown[]) => prefetchAssetUrls(...args),
}));

vi.mock("@/services/settingsService", () => ({
  settingsService: {
    getPublic: (...args: unknown[]) => getPublic(...args),
  },
}));

vi.mock("@/services/questionService", () => ({
  questionService: {
    getAll: (...args: unknown[]) => getAllQuestions(...args),
  },
}));

vi.mock("@/lib/apiClient", () => ({
  api: {
    get: (...args: unknown[]) => apiGet(...args),
  },
}));

describe("prefetchCampaignAssets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPublic.mockResolvedValue({ brandLogos: [] });
    getAllQuestions.mockResolvedValue([
      {
        text: "Pick",
        order: 1,
        options: [{ label: "Steam", imageUrl: "https://cdn.example/steam.png" }],
      },
    ]);
    apiGet.mockResolvedValue({
      data: [{ id: "p1", name: "Cap", order: 1, imageUrl: "https://cdn.example/cap.png" }],
    });
  });

  it("loads campaign content and prefetches all image URLs", async () => {
    await prefetchCampaignAssets("summer-game");

    expect(getPublic).toHaveBeenCalledWith("summer-game");
    expect(getAllQuestions).toHaveBeenCalledWith("summer-game");
    expect(apiGet).toHaveBeenCalledWith("/campaigns/summer-game/prizes");
    expect(prefetchAssetUrls).toHaveBeenCalledWith(
      expect.arrayContaining([
        "https://cdn.example/steam.png",
        "https://cdn.example/cap.png",
        expect.stringContaining("steamenergydrink.com"),
      ])
    );
  });

  it("ignores blank slugs", async () => {
    await prefetchCampaignAssets("   ");
    expect(getPublic).not.toHaveBeenCalled();
    expect(prefetchAssetUrls).not.toHaveBeenCalled();
  });
});
