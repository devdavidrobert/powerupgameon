"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { signOutAdmin } from "@/lib/adminSession";
import { setAdminCampaignSlug } from "@/lib/campaign";
import { campaignService, type Campaign } from "@/services/campaignService";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "active":
      return "bg-green-100 text-green-800";
    case "archived":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default function CampaignsAdminPage() {
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState<"draft" | "active">("draft");
  const [isCreating, setIsCreating] = useState(false);
  const [updatingSlug, setUpdatingSlug] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    setListLoading(true);
    try {
      setCampaigns(await campaignService.list());
    } catch (e) {
      console.error(e);
      alert("Failed to load campaigns.");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadCampaigns();
  }, [user, loadCampaigns]);

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

  const handleCreate = async () => {
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedName || !trimmedSlug) {
      alert("Name and slug are required.");
      return;
    }

    setIsCreating(true);
    try {
      const created = await campaignService.create({
        slug: trimmedSlug,
        name: trimmedName,
        status,
      });
      setName("");
      setSlug("");
      setSlugTouched(false);
      setStatus("draft");
      setAdminCampaignSlug(created.slug);
      await loadCampaigns();
      alert(`Campaign "${created.name}" created. It is now selected in the admin header.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create campaign.";
      alert(msg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleActivate = async (campaign: Campaign) => {
    setUpdatingSlug(campaign.slug);
    try {
      await campaignService.update(campaign.slug, { status: "active" });
      await loadCampaigns();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not activate campaign.";
      alert(msg);
    } finally {
      setUpdatingSlug(null);
    }
  };

  const handleArchive = async (campaign: Campaign) => {
    if (
      !confirm(
        `Archive "${campaign.name}"?\n\nPlayers will no longer be able to access this campaign.`
      )
    ) {
      return;
    }
    setUpdatingSlug(campaign.slug);
    try {
      await campaignService.archive(campaign.slug);
      await loadCampaigns();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not archive campaign.";
      alert(msg);
    } finally {
      setUpdatingSlug(null);
    }
  };

  const handleSelect = (campaignSlug: string) => {
    setAdminCampaignSlug(campaignSlug);
    window.location.href = "/admin/settings";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin h-8 w-8 border-b-2 border-blue-900 rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="font-bold text-slate-700">Access denied.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Campaigns</h1>
          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="text-xs font-bold text-red-600 uppercase"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <Link href="/admin" className="text-sm text-blue-900 font-bold">
          ← Back to dashboard
        </Link>

        <div className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Create campaign
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            Each campaign has its own questions, prizes, schedule, and player data. Set status to
            active when you are ready for players to register.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Display name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nairobi Activation May 2026"
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-semibold focus:outline-none focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                URL slug
              </label>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                placeholder="e.g. nairobi-may-2026"
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-semibold focus:outline-none focus:border-blue-900"
              />
              <p className="text-[10px] text-slate-400 mt-2">
                Lowercase letters, digits, and hyphens only. Public link: /c/{slug || "your-slug"}
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Initial status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "active")}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-semibold"
              >
                <option value="draft">Draft (configure first, not public)</option>
                <option value="active">Active (players can register immediately)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={isCreating || !name.trim() || !slug.trim()}
              className="w-full bg-blue-900 text-white py-4 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 disabled:opacity-50"
            >
              {isCreating ? "Creating..." : "Create campaign"}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-black text-slate-900 uppercase tracking-tight">All campaigns</h2>
            {listLoading && (
              <span className="text-xs text-slate-400 font-bold uppercase">Refreshing...</span>
            )}
          </div>

          {campaigns.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No campaigns yet. Create one above.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {campaigns.map((campaign) => (
                <li
                  key={campaign.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div>
                    <p className="font-bold text-slate-900">{campaign.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Slug: <span className="font-mono">{campaign.slug}</span> · Public: /c/
                      {campaign.slug}
                    </p>
                    <span
                      className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${statusBadgeClass(campaign.status)}`}
                    >
                      {campaign.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelect(campaign.slug)}
                      className="text-xs font-bold uppercase tracking-wider border border-slate-200 px-3 py-2 hover:bg-slate-50"
                    >
                      Select & schedule
                    </button>
                    {campaign.status !== "active" && campaign.status !== "archived" && (
                      <button
                        type="button"
                        disabled={updatingSlug === campaign.slug}
                        onClick={() => void handleActivate(campaign)}
                        className="text-xs font-bold uppercase tracking-wider border border-green-200 bg-green-50 text-green-800 px-3 py-2 hover:bg-green-100 disabled:opacity-50"
                      >
                        Activate
                      </button>
                    )}
                    {campaign.status !== "archived" && (
                      <button
                        type="button"
                        disabled={updatingSlug === campaign.slug}
                        onClick={() => void handleArchive(campaign)}
                        className="text-xs font-bold uppercase tracking-wider border border-red-100 bg-red-50 text-red-700 px-3 py-2 hover:bg-red-100 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
