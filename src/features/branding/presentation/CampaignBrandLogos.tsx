"use client";

import CachedImage from "@/features/campaignAssets/presentation/CachedImage";
import type { BrandLogo } from "../domain/brandLogo";

type CampaignBrandLogosProps = {
  logos: BrandLogo[];
  className?: string;
  logoClassName?: string;
  /** When true, inserts a vertical separator between two logos. */
  showSeparator?: boolean;
};

export default function CampaignBrandLogos({
  logos,
  className = "flex items-center justify-center gap-4",
  logoClassName = "h-20 w-auto object-contain",
  showSeparator = true,
}: CampaignBrandLogosProps) {
  if (logos.length === 0) return null;

  return (
    <div className={className}>
      {logos.map((logo, index) => (
        <span key={`${logo.url}-${logo.sortOrder}`} className="flex items-center gap-4">
          {index > 0 && showSeparator ? (
            <span
              className="hidden sm:block h-10 w-px bg-slate-300 shrink-0"
              aria-hidden="true"
            />
          ) : null}
          <CachedImage
            src={logo.url}
            alt={logo.alt?.trim() || `Partner brand ${index + 1}`}
            className={logoClassName}
          />
        </span>
      ))}
    </div>
  );
}
