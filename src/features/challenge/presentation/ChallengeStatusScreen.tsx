"use client";

import CampaignBrandLogos from "@/features/branding/presentation/CampaignBrandLogos";
import { useCampaignBrandLogos } from "@/features/branding/application/useCampaignBrandLogos";
import type { ChallengeWindowStatus } from "../domain/challengeWindow";

type ChallengeStatusScreenProps = {
  status: ChallengeWindowStatus;
  startTime?: Date | null;
  campaignSlug?: string;
};

export default function ChallengeStatusScreen({
  status,
  startTime = null,
  campaignSlug,
}: ChallengeStatusScreenProps) {
  const { logos: brandLogos } = useCampaignBrandLogos(campaignSlug);
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-bold uppercase tracking-widest">Checking Challenge...</p>
        </div>
      </div>
    );
  }

  if (status === "campaign_required") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-lg bg-white border border-slate-200 shadow-xl rounded-2xl p-10 text-center">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Campaign Required
          </h1>
          <p className="text-slate-500 text-sm mb-6">
            You must choose a campaign to play. Open the challenge link shared for your event to get
            started.
          </p>
        </div>
      </div>
    );
  }

  if (status === "campaign_not_active") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-lg bg-white border border-slate-200 shadow-xl rounded-2xl p-10 text-center">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Campaign Not Available
          </h1>
          <p className="text-slate-500 text-sm mb-6">
            This campaign is not currently active. Please check the event link or ask the team for
            the latest challenge.
          </p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-lg bg-white border border-slate-200 shadow-xl rounded-2xl p-10 text-center">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Challenge Unavailable
          </h1>
          <p className="text-slate-500 text-sm mb-6">
            We could not verify whether this challenge is open. Please refresh and try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-4 bg-slate-900 text-white font-bold uppercase tracking-widest rounded-xl hover:bg-slate-800 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const background = (
    <div className="fixed inset-0 pointer-events-none z-0">
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60" />
    </div>
  );

  if (status === "ended") {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 flex items-center justify-center p-4">
        {background}
        <div className="relative z-10 w-full max-w-lg bg-white/80 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-10 text-center animate-fade-in">
          <CampaignBrandLogos
            logos={brandLogos}
            className="flex items-center justify-center gap-4 mb-8"
            logoClassName="h-20 w-auto object-contain mx-auto grayscale opacity-70"
          />
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Challenge Closed
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">
            The Steam Energy Challenge has ended.
          </p>
          <div className="bg-slate-100 text-slate-600 rounded-xl p-6 mb-8 border border-slate-200">
            <p className="font-bold text-sm mb-2">Thank you for participating!</p>
            <p className="text-xs leading-relaxed">
              Winners tuone uko nyuma ya tent. Follow our social media pages for updates from the team.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-red-400 uppercase tracking-wider">
            <span className="w-2 h-2 bg-red-400 rounded-full" />
            Submission Period Ended
          </div>
        </div>
      </div>
    );
  }

  if (status === "not_started") {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 flex items-center justify-center p-4">
        {background}
        <div className="relative z-10 w-full max-w-lg bg-white/80 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-10 text-center animate-fade-in">
          <CampaignBrandLogos
            logos={brandLogos}
            className="flex items-center justify-center gap-4 mb-8"
            logoClassName="h-20 w-auto object-contain mx-auto"
          />
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Coming Soon
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">
            The challenge will be starting soon.
          </p>
          {startTime ? (
            <div className="bg-slate-900 text-white rounded-xl p-6 mb-8 shadow-lg shadow-blue-900/20">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                Be Ready At:
              </p>
              <p className="text-xl md:text-2xl font-bold text-yellow-400">
                {startTime.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
              </p>
              <p className="text-3xl md:text-4xl font-black mt-2">
                {startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          ) : null}
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
            System Standby
          </div>
        </div>
      </div>
    );
  }

  if (status === "already_completed") {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 flex items-center justify-center p-4">
        {background}
        <div className="relative z-10 w-full max-w-lg bg-white/80 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-10 text-center animate-fade-in">
          <CampaignBrandLogos
            logos={brandLogos}
            className="flex items-center justify-center gap-4 mb-8"
            logoClassName="h-20 w-auto object-contain mx-auto"
          />
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Already Played
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">
            You have already completed this challenge.
          </p>
          <div className="bg-slate-100 text-slate-600 rounded-xl p-6 border border-slate-200">
            <p className="font-bold text-sm mb-2">Thank you for participating!</p>
            <p className="text-xs leading-relaxed">
              Each person may only enter once. If you won a prize, please show your confirmation
              screen to our team.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
