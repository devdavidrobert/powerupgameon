const PUBLIC_STORAGE_KEY = "steam_campaign_slug";
const ADMIN_STORAGE_KEY = "admin_campaign_slug";

export const CAMPAIGN_REQUIRED_MESSAGE = "You must choose a campaign to play.";

export function getCampaignSlug(): string | null {
  if (typeof window !== "undefined") {
    const stored = sessionStorage.getItem(PUBLIC_STORAGE_KEY);
    if (stored?.trim()) return stored.trim();
  }
  return null;
}

export function setCampaignSlug(slug: string): void {
  if (typeof window !== "undefined") {
    sessionStorage.setItem(PUBLIC_STORAGE_KEY, slug.trim());
  }
}

export function getAdminCampaignSlug(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem(ADMIN_STORAGE_KEY);
  }
  return null;
}

export function hasAdminCampaignSelected(): boolean {
  return Boolean(getAdminCampaignSlug());
}

export function setAdminCampaignSlug(slug: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ADMIN_STORAGE_KEY, slug);
  }
}

export function campaignApiPathFor(slug: string, segment: string): string {
  const normalized = segment.startsWith("/") ? segment : `/${segment}`;
  return `/campaigns/${slug}${normalized}`;
}

export function requireCampaignSlug(explicitSlug?: string): string {
  const slug = explicitSlug?.trim() || getCampaignSlug();
  if (!slug) {
    throw new CampaignRequiredError();
  }
  return slug;
}

export class CampaignRequiredError extends Error {
  readonly code = "CAMPAIGN_REQUIRED";

  constructor(message = CAMPAIGN_REQUIRED_MESSAGE) {
    super(message);
    this.name = "CampaignRequiredError";
  }
}

export function campaignApiPath(segment: string, explicitSlug?: string): string {
  return campaignApiPathFor(requireCampaignSlug(explicitSlug), segment);
}

export function adminCampaignApiPath(segment: string): string {
  const slug = getAdminCampaignSlug();
  if (!slug) {
    throw new Error("No campaign selected. Choose a campaign from the admin home screen.");
  }
  const normalized = segment.startsWith("/") ? segment : `/${segment}`;
  return `/campaigns/${slug}${normalized}`;
}

export function requestGeolocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }
    );
  });
}
