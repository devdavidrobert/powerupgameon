"use client";

import { useEffect, useState } from "react";
import { campaignService, type Campaign } from "@/services/campaignService";
import { getAdminCampaignSlug, setAdminCampaignSlug } from "@/lib/campaign";

export function CampaignSelector() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [slug, setSlug] = useState(getAdminCampaignSlug());

  useEffect(() => {
    campaignService
      .list()
      .then(setCampaigns)
      .catch(console.error);
  }, []);

  return (
    <label className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wider">
      Campaign
      <select
        value={slug}
        onChange={(e) => {
          setSlug(e.target.value);
          setAdminCampaignSlug(e.target.value);
          window.location.reload();
        }}
        className="normal-case font-medium border border-slate-200 rounded px-2 py-1 text-slate-900 bg-white"
      >
        {campaigns.length === 0 ? (
          <option value={slug}>{slug}</option>
        ) : (
          campaigns.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name} ({c.slug})
            </option>
          ))
        )}
      </select>
      <a
        href="/admin/campaigns"
        className="normal-case font-bold text-blue-900 hover:underline"
        title="Create or manage campaigns"
      >
        + New
      </a>
    </label>
  );
}
