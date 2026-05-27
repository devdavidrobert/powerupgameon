import type { BrandLogo } from "@/features/branding/domain/brandLogo";
import type { Question } from "@/types/question";
import type { Prize } from "@/types/prize";

function pushUrl(urls: Set<string>, value: string | null | undefined): void {
  const trimmed = value?.trim();
  if (trimmed) urls.add(trimmed);
}

/** Collect unique remote image URLs from campaign content. */
export function collectCampaignAssetUrls(input: {
  questions?: Question[];
  brandLogos?: BrandLogo[];
  prizes?: Prize[];
}): string[] {
  const urls = new Set<string>();

  for (const question of input.questions ?? []) {
    for (const option of question.options ?? []) {
      pushUrl(urls, option.imageUrl);
    }
  }

  for (const logo of input.brandLogos ?? []) {
    pushUrl(urls, logo.url);
  }

  for (const prize of input.prizes ?? []) {
    pushUrl(urls, prize.imageUrl);
  }

  return [...urls];
}
