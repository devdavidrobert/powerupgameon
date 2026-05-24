"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { campaignService, type Campaign } from "@/services/campaignService";
import { useAuth } from "@/hooks/useAuth";
import { getAdminCampaignSlug, setAdminCampaignSlug } from "@/lib/campaign";

export function CampaignSelector() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [slug, setSlug] = useState<string>("");

  useEffect(() => {
    setSlug(getAdminCampaignSlug() ?? "");
  }, []);

  useEffect(() => {
    if (!user) return;
    campaignService
      .list()
      .then(setCampaigns)
      .catch(console.error);
  }, [user]);

  if (!slug) return null;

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
      <Link
        href="/admin?create=1"
        className="normal-case font-bold text-blue-900 hover:underline"
        title="Create a new campaign"
      >
        + New
      </Link>
    </label>
  );
}
