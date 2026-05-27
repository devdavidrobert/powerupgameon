"use client";

import { KenafricLogo } from "@/components/KenafricLogo";
import { useRotatingLoadingMessage } from "../application/useRotatingLoadingMessage";
import {
  LOADING_SPLASH_HEADLINES,
  type LoadingSplashVariant,
} from "../domain/loadingMessages";

type CampaignLoadingSplashProps = {
  variant?: LoadingSplashVariant;
};

function SplashOrbitLoader() {
  return (
    <div className="relative mx-auto mb-8 h-28 w-28">
      <div className="absolute inset-0 rounded-full border-2 border-dashed border-blue-200/80 animate-splash-orbit" />
      <div
        className="absolute inset-2 rounded-full border-2 border-yellow-400/70 animate-splash-orbit-reverse"
        style={{ animationDuration: "2.8s" }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 shadow-lg shadow-blue-900/30 animate-splash-float">
          <svg
            viewBox="0 0 48 48"
            className="h-9 w-9 text-yellow-300"
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
            <path
              d="M24 8 L27 18 L38 20 L29 27 L31 38 L24 32 L17 38 L19 27 L10 20 L21 18 Z"
              fill="currentColor"
            />
          </svg>
          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-yellow-400 animate-pulse" />
        </div>
      </div>
      <span className="absolute left-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-blue-500 animate-splash-orbit-dot" />
      <span
        className="absolute right-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-yellow-400 animate-splash-orbit-dot"
        style={{ animationDelay: "0.6s" }}
      />
      <span
        className="absolute bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-purple-400 animate-splash-orbit-dot"
        style={{ animationDelay: "1.2s" }}
      />
    </div>
  );
}

function FloatingDecor() {
  const pieces = [
    { className: "left-[8%] top-[18%] h-3 w-3 bg-yellow-300/80", delay: "0s" },
    { className: "right-[12%] top-[22%] h-2 w-2 bg-blue-400/70", delay: "0.8s" },
    { className: "left-[14%] bottom-[24%] h-2.5 w-2.5 bg-purple-300/70", delay: "1.4s" },
    { className: "right-[10%] bottom-[20%] h-4 w-4 bg-orange-300/60", delay: "0.4s" },
    { className: "left-1/2 top-[10%] h-2 w-2 bg-blue-300/60", delay: "1s" },
  ];

  return (
    <>
      {pieces.map((piece) => (
        <span
          key={piece.className}
          className={`pointer-events-none absolute rounded-full blur-[0.5px] animate-splash-float ${piece.className}`}
          style={{ animationDelay: piece.delay }}
        />
      ))}
    </>
  );
}

export default function CampaignLoadingSplash({
  variant = "assets",
}: CampaignLoadingSplashProps) {
  const message = useRotatingLoadingMessage(variant);
  const headline = LOADING_SPLASH_HEADLINES[variant];

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-[-12%] right-[-8%] h-[520px] w-[520px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[90px] opacity-70 animate-splash-glow" />
        <div
          className="absolute bottom-[-14%] left-[-10%] h-[620px] w-[620px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[90px] opacity-70 animate-splash-glow"
          style={{ animationDelay: "1.5s" }}
        />
        <FloatingDecor />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-md animate-fade-in rounded-3xl border border-white/70 bg-white/80 p-8 text-center shadow-xl shadow-blue-900/10 backdrop-blur-md">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.35em] text-blue-900/70">
            Power Up Game On
          </p>
          <h1 className="mb-6 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
            {headline}
          </h1>

          <SplashOrbitLoader />

          <p
            key={message}
            className="min-h-[3rem] text-sm font-semibold leading-relaxed text-slate-600 animate-fade-in md:text-base"
          >
            {message}
          </p>

          <div className="mt-8 overflow-hidden rounded-full bg-slate-100">
            <div className="relative h-2 w-full overflow-hidden rounded-full">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-900/10 via-blue-900/20 to-blue-900/10" />
              <div className="absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-blue-900 via-yellow-400 to-blue-600 animate-splash-shimmer" />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="h-2 w-2 rounded-full bg-blue-900 animate-splash-bounce"
                style={{ animationDelay: `${dot * 0.15}s` }}
              />
            ))}
          </div>
        </div>

        <footer className="mt-10 text-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Powered by
          </p>
          <KenafricLogo className="mx-auto h-9 w-auto opacity-80" />
        </footer>
      </div>
    </div>
  );
}
