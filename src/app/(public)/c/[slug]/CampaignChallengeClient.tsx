"use client";

import { useLayoutEffect } from "react";
import { useCampaignAssetPrefetch } from "@/features/campaignAssets/application/useCampaignAssetPrefetch";
import ChallengeHome from "@/features/challenge/presentation/ChallengeHome";
import { setCampaignSlug } from "@/lib/campaign";

export default function CampaignChallengeClient({ slug }: { slug: string }) {
  const assetsReady = useCampaignAssetPrefetch(slug);

  useLayoutEffect(() => {
    setCampaignSlug(slug);
  }, [slug]);

  if (!assetsReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-bold uppercase tracking-widest">Loading assets...</p>
        </div>
      </div>
    );
  }

  return <ChallengeHome campaignSlug={slug} key={slug} />;
}
