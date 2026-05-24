"use client";

import { useLayoutEffect } from "react";
import Home from "../../page";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignChallengeClient({ slug }: { slug: string }) {
  useLayoutEffect(() => {
    setCampaignSlug(slug);
  }, [slug]);

  return <Home campaignSlug={slug} key={slug} />;
}
