"use client";

import { useLayoutEffect } from "react";
import { prefetchCampaignAssets } from "@/features/campaignAssets/application/prefetchCampaignAssets";
import ChallengeHome from "@/features/challenge/presentation/ChallengeHome";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignChallengeClient({ slug }: { slug: string }) {
  useLayoutEffect(() => {
    setCampaignSlug(slug);
    void prefetchCampaignAssets(slug);
  }, [slug]);

  return <ChallengeHome campaignSlug={slug} key={slug} />;
}
