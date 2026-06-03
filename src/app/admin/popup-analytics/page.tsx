"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { signOutAdmin } from "@/lib/adminSession";
import { CampaignSelector } from "@/components/admin/CampaignSelector";
import { popupAnalyticsService } from "@/features/popupAnalytics/application/popupAnalyticsService";
import type { PopupAnalyticsSummary, PopupTypeAnalytics } from "@/features/popupAnalytics/domain/popupAnalytics";

const EMPTY_METRICS: PopupTypeAnalytics = {
  impressions: 0,
  clicks: 0,
  dismissals: 0,
  clickThroughRate: 0,
  dismissalRate: 0,
};

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function MetricCard({
  title,
  description,
  metrics,
}: {
  title: string;
  description: string;
  metrics: PopupTypeAnalytics;
}) {
  return (
    <div className="bg-white border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg font-black text-slate-900 uppercase tracking-wide mb-1">{title}</h3>
      <p className="text-xs text-slate-500 mb-6">{description}</p>

      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Impressions</dt>
          <dd className="text-2xl font-black text-slate-900">{metrics.impressions}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Clicks</dt>
          <dd className="text-2xl font-black text-blue-900">{metrics.clicks}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Click-through</dt>
          <dd className="text-xl font-bold text-green-700">{formatPercent(metrics.clickThroughRate)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Dismissed</dt>
          <dd className="text-xl font-bold text-amber-700">{metrics.dismissals}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function PopupAnalyticsPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<PopupAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await popupAnalyticsService.getSummary();
      setSummary(data);
    } catch (err) {
      console.error(err);
      setError("Could not load popup analytics for this campaign.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) router.replace("/login?from=/admin/popup-analytics");
    });
    return unsub;
  }, [router]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const belowThreshold = summary?.below_threshold ?? EMPTY_METRICS;
  const win = summary?.win ?? EMPTY_METRICS;
  const consolation = summary?.consolation ?? EMPTY_METRICS;
  const totals = summary?.totals ?? {
    impressions: 0,
    clicks: 0,
    dismissals: 0,
    clickThroughRate: 0,
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              Popup Analytics
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <CampaignSelector />
            <button
              type="button"
              onClick={() => signOutAdmin()}
              className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <Link href="/admin/campaign" className="text-sm text-blue-900 font-bold">
          ← Campaign modules
        </Link>

        <div className="flex items-end justify-between gap-4 mt-6 mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
              Pop-up performance
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Impressions, button clicks, and dismissals for outcome pop-ups in the selected campaign.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSummary()}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-slate-900 text-white hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading analytics...</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : (
          <div className="space-y-8">
            <div className="bg-slate-900 text-white p-6 rounded-sm">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300 mb-2">
                Campaign totals
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-xs text-slate-300">Impressions</p>
                  <p className="text-3xl font-black">{totals.impressions}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-300">Clicks</p>
                  <p className="text-3xl font-black">{totals.clicks}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-300">Click-through</p>
                  <p className="text-3xl font-black">{formatPercent(totals.clickThroughRate)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-300">Dismissed</p>
                  <p className="text-3xl font-black">{totals.dismissals}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <MetricCard
                title="Below threshold"
                description="Shown when a player does not qualify for the spin wheel."
                metrics={belowThreshold}
              />
              <MetricCard
                title="Win"
                description="Shown after the wheel lands on a real prize."
                metrics={win}
              />
              <MetricCard
                title="Consolation"
                description="Shown after the wheel lands on a non-prize segment."
                metrics={consolation}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
