import {
  normalizeBrandLogos,
  resolveDisplayBrandLogos,
} from "@/features/branding/domain/brandLogo";
import { api } from "@/lib/apiClient";
import { campaignApiPathFor } from "@/lib/campaign";
import { questionService } from "@/services/questionService";
import { settingsService } from "@/services/settingsService";
import type { Prize } from "@/types/prize";
import { collectCampaignAssetUrls } from "../domain/collectAssetUrls";
import { prefetchAssetUrls } from "./campaignAssetCache";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

async function fetchPrizes(campaignSlug: string): Promise<Prize[]> {
  try {
    const res = await api.get<ApiResponse<Prize[]>>(
      campaignApiPathFor(campaignSlug, "/prizes")
    );
    return res.data ?? [];
  } catch {
    return [];
  }
}

/** Fetch campaign content and warm the local asset cache for all image URLs. */
export async function prefetchCampaignAssets(campaignSlug: string): Promise<void> {
  const slug = campaignSlug.trim();
  if (!slug) return;

  const [settings, questions, prizes] = await Promise.all([
    settingsService.getPublic(slug),
    questionService.getAll(slug),
    fetchPrizes(slug),
  ]);

  const brandLogos = resolveDisplayBrandLogos(normalizeBrandLogos(settings.brandLogos));
  const urls = collectCampaignAssetUrls({ questions, brandLogos, prizes });
  await prefetchAssetUrls(urls);
}
