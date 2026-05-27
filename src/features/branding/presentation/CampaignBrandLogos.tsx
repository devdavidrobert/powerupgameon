"use client";

import CachedImage from "@/features/campaignAssets/presentation/CachedImage";
import type { BrandLogo } from "../domain/brandLogo";

type CampaignBrandLogosProps = {
  logos: BrandLogo[];
  className?: string;
  /** Shared height slot — shorter logos scale up to fill this height. */
  logoHeightClass?: string;
  logoClassName?: string;
  logoMaxWidthClass?: string;
  /** When true, inserts a vertical separator between two logos. */
  showSeparator?: boolean;
};

export default function CampaignBrandLogos({
  logos,
  className = "flex items-center justify-center gap-4",
  logoHeightClass = "h-20",
  logoClassName = "",
  logoMaxWidthClass = "max-w-[9rem] sm:max-w-[11rem]",
  showSeparator = true,
}: CampaignBrandLogosProps) {
  if (logos.length === 0) return null;

  return (
    <div className={className}>
      {logos.map((logo, index) => (
        <span key={`${logo.url}-${logo.sortOrder}`} className="flex items-center gap-4">
          {index > 0 && showSeparator ? (
            <span
              className={`hidden sm:block w-px shrink-0 self-stretch bg-slate-300 ${logoHeightClass}`}
              aria-hidden="true"
            />
          ) : null}
          <span
            className={`inline-flex shrink-0 items-center justify-center ${logoHeightClass} ${logoMaxWidthClass}`}
          >
            <CachedImage
              src={logo.url}
              alt={logo.alt?.trim() || `Partner brand ${index + 1}`}
              className={`max-h-full max-w-full w-auto object-contain ${logoClassName}`.trim()}
            />
          </span>
        </span>
      ))}
    </div>
  );
}
