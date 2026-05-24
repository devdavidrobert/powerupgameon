"use client";

import { useLayoutEffect } from "react";
import ChallengeHome from "@/features/challenge/presentation/ChallengeHome";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignChallengeClient({ slug }: { slug: string }) {
  useLayoutEffect(() => {
    setCampaignSlug(slug);
  }, [slug]);

  return <ChallengeHome campaignSlug={slug} key={slug} />;
}
