/** Default Steam logo when a campaign has no brand logos configured. */
export const DEFAULT_BRAND_LOGO_URL =
  "https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png";

export const DEFAULT_BRAND_LOGO_ALT = "Steam Energy";

export const MAX_BRAND_LOGOS = 2;

export interface BrandLogo {
  url: string;
  alt?: string | null;
  sortOrder: number;
}

export function sortBrandLogos(logos: BrandLogo[]): BrandLogo[] {
  return [...logos].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function normalizeBrandLogos(raw: unknown): BrandLogo[] {
  if (!Array.isArray(raw)) return [];

  const logos: BrandLogo[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const record = item as Record<string, unknown>;
    const url = typeof record.url === "string" ? record.url.trim() : "";
    if (!url) return;
    const alt =
      typeof record.alt === "string" && record.alt.trim() ? record.alt.trim() : undefined;
    const sortOrder =
      typeof record.sortOrder === "number" && Number.isFinite(record.sortOrder)
        ? record.sortOrder
        : index;
    logos.push({ url, alt, sortOrder });
  });

  return sortBrandLogos(logos).slice(0, MAX_BRAND_LOGOS);
}

/** Logos to display on the public form — campaign logos or Steam default. */
export function resolveDisplayBrandLogos(logos: BrandLogo[]): BrandLogo[] {
  if (logos.length > 0) return logos;
  return [{ url: DEFAULT_BRAND_LOGO_URL, alt: DEFAULT_BRAND_LOGO_ALT, sortOrder: 0 }];
}

export function withSortOrder(logos: BrandLogo[]): BrandLogo[] {
  return logos.map((logo, index) => ({ ...logo, sortOrder: index }));
}

export function moveBrandLogo(logos: BrandLogo[], fromIndex: number, toIndex: number): BrandLogo[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return logos;
  if (fromIndex >= logos.length || toIndex >= logos.length) return logos;

  const next = [...logos];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return withSortOrder(next);
}
