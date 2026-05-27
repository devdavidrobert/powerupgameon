"use client";

import CachedImage from "@/features/campaignAssets/presentation/CachedImage";
import type { BrandLogo } from "../domain/brandLogo";

type CampaignBrandLogosProps = {
  logos: BrandLogo[];
  className?: string;
  /** Fixed height for every logo slot. */
  logoHeightClass?: string;
  logoClassName?: string;
  /** Fixed width for every logo slot (use `w-*`, not `max-w-*`). */
  logoWidthClass?: string;
  /** @deprecated Use `logoWidthClass` with `w-*` sizing instead. */
  logoMaxWidthClass?: string;
  /** When true, inserts a vertical separator between two logos. */
  showSeparator?: boolean;
};

export default function CampaignBrandLogos({
  logos,
  className = "flex items-center justify-center gap-4",
  logoHeightClass = "h-20",
  logoClassName = "",
  logoWidthClass,
  logoMaxWidthClass = "w-[9rem] sm:w-[11rem]",
  showSeparator = true,
}: CampaignBrandLogosProps) {
  if (logos.length === 0) return null;

  const slotWidthClass = logoWidthClass ?? logoMaxWidthClass;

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
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${logoHeightClass} ${slotWidthClass}`}
          >
            <CachedImage
              src={logo.url}
              alt={logo.alt?.trim() || `Partner brand ${index + 1}`}
              className={`size-full object-contain object-center ${logoClassName}`.trim()}
            />
          </span>
        </span>
      ))}
    </div>
  );
}
