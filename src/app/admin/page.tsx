"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function AdminCampaignHubPage() {
  const router = useRouter();
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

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
    if (new URLSearchParams(window.location.search).get("create") === "1") {
      setShowCreate(true);
    }
  }, []);

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name));
    }
  }, [name, slugTouched]);

  const openCampaign = (campaignSlug: string) => {
    setAdminCampaignSlug(campaignSlug);
    router.push("/admin/campaign");
  };

  const resetCreateForm = () => {
    setName("");
    setSlug("");
    setSlugTouched(false);
    setStatus("draft");
  };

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
      resetCreateForm();
      setShowCreate(false);
      await loadCampaigns();
      openCampaign(created.slug);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create campaign.";
      alert(msg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleActivate = async (campaign: Campaign, e: React.MouseEvent) => {
    e.stopPropagation();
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

  const handleArchive = async (campaign: Campaign, e: React.MouseEvent) => {
    e.stopPropagation();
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Steam Energy"
              className="h-8 object-contain"
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
              Campaigns
            </h1>
          </div>
          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
              Select a campaign
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Choose an existing campaign or create a new one to manage settings, questions, prizes,
              and player data.
            </p>
          </div>
          {listLoading && (
            <span className="text-xs text-slate-400 font-bold uppercase">Refreshing...</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="group min-h-[180px] bg-white border-2 border-dashed border-slate-200 hover:border-blue-900 hover:bg-blue-50/30 transition-all duration-300 flex flex-col items-center justify-center gap-3 p-6"
          >
            <div className="w-14 h-14 rounded-full bg-blue-50 group-hover:bg-blue-900 flex items-center justify-center transition-colors">
              <svg
                className="w-8 h-8 text-blue-900 group-hover:text-white transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="text-sm font-bold text-slate-700 group-hover:text-blue-900 uppercase tracking-wider">
              New campaign
            </span>
          </button>

          {campaigns.map((campaign) => (
            <button
              key={campaign.id}
              type="button"
              onClick={() => openCampaign(campaign.slug)}
              className="group text-left bg-white border border-slate-200 shadow-sm hover:shadow-lg hover:border-blue-900 transition-all duration-300 p-6 flex flex-col min-h-[180px]"
            >
              <div className="flex-1">
                <p className="font-bold text-slate-900 group-hover:text-blue-900 text-lg">
                  {campaign.name}
                </p>
                <p className="text-xs text-slate-500 mt-2 font-mono">/{campaign.slug}</p>
                <span
                  className={`inline-block mt-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${statusBadgeClass(campaign.status)}`}
                >
                  {campaign.status}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-4 border-t border-slate-100">
                {campaign.status !== "active" && campaign.status !== "archived" && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => void handleActivate(campaign, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleActivate(campaign, e as unknown as React.MouseEvent);
                    }}
                    className={`text-[10px] font-bold uppercase tracking-wider border border-green-200 bg-green-50 text-green-800 px-2 py-1 hover:bg-green-100 ${updatingSlug === campaign.slug ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    Activate
                  </span>
                )}
                {campaign.status !== "archived" && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => void handleArchive(campaign, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleArchive(campaign, e as unknown as React.MouseEvent);
                    }}
                    className={`text-[10px] font-bold uppercase tracking-wider border border-red-100 bg-red-50 text-red-700 px-2 py-1 hover:bg-red-100 ${updatingSlug === campaign.slug ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    Archive
                  </span>
                )}
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-blue-900 opacity-0 group-hover:opacity-100 transition-opacity">
                  Open →
                </span>
              </div>
            </button>
          ))}
        </div>

        {campaigns.length === 0 && !listLoading && (
          <p className="mt-6 text-sm text-slate-500 text-center">
            No campaigns yet. Click the plus card to create your first campaign.
          </p>
        )}
      </main>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 shadow-xl w-full max-w-lg p-8 rounded-sm">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                  New campaign
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  You will configure questions, prizes, and schedule after creation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  resetCreateForm();
                }}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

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
                  Public link: /c/{slug || "your-slug"}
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

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreate(false);
                    resetCreateForm();
                  }}
                  className="flex-1 border border-slate-200 py-4 font-bold text-sm uppercase tracking-widest text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleCreate()}
                  disabled={isCreating || !name.trim() || !slug.trim()}
                  className="flex-1 bg-blue-900 text-white py-4 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 disabled:opacity-50"
                >
                  {isCreating ? "Creating..." : "Create & open"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
