"use client";

import { useLayoutEffect } from "react";
import { useCampaignAssetPrefetch } from "@/features/campaignAssets/application/useCampaignAssetPrefetch";
import CampaignLoadingSplash from "@/features/campaignAssets/presentation/CampaignLoadingSplash";
import ChallengeHome from "@/features/challenge/presentation/ChallengeHome";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignChallengeClient({ slug }: { slug: string }) {
  const assetsReady = useCampaignAssetPrefetch(slug);

  useLayoutEffect(() => {
    setCampaignSlug(slug);
  }, [slug]);

  if (!assetsReady) {
    return <CampaignLoadingSplash variant="assets" />;
  }

  return <ChallengeHome campaignSlug={slug} key={slug} />;
}
