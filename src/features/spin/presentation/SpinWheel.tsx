"use client";

import { useMemo, useEffect, useState } from "react";
import { prefetchAssetUrls } from "@/features/campaignAssets/application/campaignAssetCache";
import CachedImage from "@/features/campaignAssets/presentation/CachedImage";
import { useChallengeProbe } from "@/features/challenge/presentation/ChallengeGate";
import PlayerExitButton from "@/features/playerOutcome/presentation/PlayerExitButton";
import TrackedPopup from "@/features/popupAnalytics/presentation/TrackedPopup";
import {
  normalizePlayerOutcomeCopy,
  resolveExitButtonLabel,
  resolvePlayerOutcomeCopy,
  type ResolvedPlayerOutcomeCopy,
} from "@/features/playerOutcome/domain/playerOutcomeCopy";
import { getCampaignSlug } from "@/lib/campaign";
import { prizeService } from "@/services/prizeService";
import { settingsService } from "@/services/settingsService";
import type { Prize } from "@/types/prize";
import { useSpinWheel } from "../application/useSpinWheel";
import { SPIN_SEGMENT_MISMATCH_MESSAGE } from "../domain/spinErrors";
import { validatePrizeIds } from "../domain/spinWheelRotation";
import { collectCampaignAssetUrls } from "@/features/campaignAssets/domain/collectAssetUrls";

const SEGMENT_COLORS = ["#002060", "#F59E0B", "#FFFFFF"];

export default function SpinWheel() {
  const { reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed } =
    useChallengeProbe();
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [playerOutcomeCopy, setPlayerOutcomeCopy] = useState<ResolvedPlayerOutcomeCopy>(() =>
    resolvePlayerOutcomeCopy(null)
  );

  const {
    rotation,
    transitionMs,
    transitionEasing,
    isInteractionLocked,
    buttonLabel,
    error,
    prize,
    wonPrizeObj,
    display,
    spin,
    phase,
  } = useSpinWheel(prizes);

  const { name, score, total } = display;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  useEffect(() => {
    const campaignSlug = getCampaignSlug();
    if (!campaignSlug) return;

    void settingsService.getPublic(campaignSlug).then((settings) => {
      setPlayerOutcomeCopy(
        resolvePlayerOutcomeCopy(normalizePlayerOutcomeCopy(settings.playerOutcomeCopy))
      );
    });
  }, []);

  useEffect(() => {
    const unsub = prizeService.subscribe(
      (data) => {
        void (async () => {
          const sorted = data.sort((a, b) => a.order - b.order);
          try {
            validatePrizeIds(sorted);
            setConfigError("");
          } catch {
            setConfigError(SPIN_SEGMENT_MISMATCH_MESSAGE);
          }
          await prefetchAssetUrls(collectCampaignAssetUrls({ prizes: sorted }));
          setPrizes(sorted);
          setLoading(false);
          reportChallengeReady();
        })();
      },
      (err) => {
        if (!reportChallengeApiError(err)) {
          reportChallengeProbeFailed();
        }
        setLoading(false);
      }
    );
    return unsub;
  }, [reportChallengeApiError, reportChallengeReady, reportChallengeProbeFailed]);

  const wheelGradient = useMemo(() => {
    if (!prizes.length) return "#333 0% 100%";
    return prizes
      .map((_, i) => {
        const p = 100 / prizes.length;
        return `${SEGMENT_COLORS[i % SEGMENT_COLORS.length]} ${i * p}% ${(i + 1) * p}%`;
      })
      .join(", ");
  }, [prizes]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (configError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-md text-sm font-bold max-w-md text-center">
          {configError}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="text-center mb-10 space-y-2">
        <h1 className="text-2xl md:text-3xl font-black text-slate-800 uppercase tracking-tight">
          Your Rewards Await You
        </h1>
        <p className="text-sm font-semibold text-slate-500">{name}, spin the wheel to get some goodies!</p>
        <div className="inline-block bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm text-sm font-bold text-slate-500">
          Score:{" "}
          <span className="text-blue-900">
            {score}/{total}
          </span>{" "}
          ({percentage}%)
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md text-sm font-bold">
          {error}
        </div>
      )}

      <div className="relative w-[320px] h-[320px] md:w-[450px] md:h-[450px]">
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
          <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[30px] border-t-red-600 drop-shadow-md" />
        </div>

        <div className="w-full h-full rounded-full border-8 border-slate-800 shadow-2xl relative bg-white overflow-hidden">
          <div
            className="w-full h-full relative"
            style={{
              background: `conic-gradient(${wheelGradient})`,
              transform: `rotate(${rotation}deg)`,
              transition:
                phase === "landing"
                  ? `transform ${transitionMs}ms ${transitionEasing}`
                  : "none",
            }}
          >
            {prizes.map((p, i) => {
              const sliceAngle = 360 / prizes.length;
              const rotateAngle = i * sliceAngle + sliceAngle / 2;
              const colorIndex = i % SEGMENT_COLORS.length;
              const currentColor = SEGMENT_COLORS[colorIndex];
              const isLightBackground = currentColor === "#F59E0B" || currentColor === "#FFFFFF";
              const textColor = isLightBackground ? "text-slate-900" : "text-white";
              const isEmoji = p.name === "So Close" && !p.imageUrl;

              return (
                <div
                  key={p.id}
                  className="absolute inset-0 flex justify-center"
                  style={{
                    transform: `rotate(${rotateAngle}deg)`,
                    transformOrigin: "center center",
                  }}
                >
                  <div className="h-[50%] pt-6 md:pt-8 flex justify-end pb-2">
                    {p.imageUrl ? (
                      <CachedImage
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-10 h-10 md:w-14 md:h-14 object-contain drop-shadow-sm"
                        style={{ transform: `rotate(-${rotateAngle}deg)` }}
                      />
                    ) : (
                      <span
                        className={`
                            font-black uppercase tracking-wider whitespace-nowrap ${textColor}
                            ${isEmoji ? "text-3xl md:text-4xl leading-none" : "text-sm md:text-sm"}
                        `}
                        style={{
                          writingMode: "vertical-rl",
                          textOrientation: isEmoji ? "upright" : "mixed",
                          textShadow:
                            isLightBackground || isEmoji ? "none" : "0 1px 2px rgba(0,0,0,0.5)",
                        }}
                      >
                        {p.name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg z-10 border-4 border-slate-100 flex items-center justify-center">
            <span className="text-[10px] font-black text-slate-700">STEAM</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={spin}
        disabled={isInteractionLocked}
        className={`
          mt-12 px-12 py-4 rounded-full font-bold text-lg uppercase tracking-widest text-white shadow-xl transition-all
          ${
            isInteractionLocked
              ? "bg-slate-400 cursor-not-allowed transform-none"
              : "bg-blue-900 hover:bg-blue-800 hover:-translate-y-1 hover:shadow-blue-900/30"
          }
        `}
      >
        {buttonLabel}
      </button>

      {prize && wonPrizeObj && (
        <TrackedPopup
          campaignSlug={getCampaignSlug() ?? ""}
          popupType={wonPrizeObj.isRealPrize ? "win" : "consolation"}
        >
          {(trackClick) => (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
              <div className="bg-white w-full max-w-sm rounded-2xl p-8 text-center shadow-2xl animate-fade-in">
                <h2 className="text-2xl font-black text-slate-900 uppercase mb-2">
                  {wonPrizeObj.isRealPrize
                    ? playerOutcomeCopy.winTitle
                    : playerOutcomeCopy.consolationTitle}
                </h2>

                <div className="my-6 py-4 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                    You Landed On
                  </p>
                  {wonPrizeObj.imageUrl ? (
                    <CachedImage
                      src={wonPrizeObj.imageUrl}
                      alt={wonPrizeObj.name}
                      className="h-24 w-24 object-contain mx-auto mb-2"
                    />
                  ) : null}
                  <p className="text-3xl font-black text-blue-900 uppercase">{wonPrizeObj.name}</p>
                </div>

                <p className="text-sm text-slate-600 mb-8 font-medium leading-relaxed">
                  {wonPrizeObj.isRealPrize
                    ? playerOutcomeCopy.winMessage
                    : playerOutcomeCopy.consolationMessage}
                </p>

                <PlayerExitButton
                  label={resolveExitButtonLabel(playerOutcomeCopy, "Back to Home")}
                  url={playerOutcomeCopy.exitButtonUrl || undefined}
                  fallbackHref="/"
                  onTrackClick={trackClick}
                  className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-slate-800 transition-colors"
                />
              </div>
            </div>
          )}
        </TrackedPopup>
      )}
    </div>
  );
}
