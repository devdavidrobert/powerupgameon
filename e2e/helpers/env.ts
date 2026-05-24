/** Shared E2E configuration — mirrors powerupgameon_api stress-test env vars. */

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
export const API_URL = process.env.API_URL ?? "http://localhost:4000/api";
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");
/** Set in global-setup after auto-discovery; defaults to "default" until then. */
export const CAMPAIGN_SLUG = process.env.CAMPAIGN_SLUG ?? "default";
export const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "";
export const E2E_PROFILE = process.env.E2E_PROFILE ?? "smoke";

/** Nairobi CBD — inside typical campaign geofence (matches k6 stress test). */
export const GEO_INSIDE = { latitude: -1.286389, longitude: 36.817223 };

export const STRESS_CONCURRENT_PLAYERS = Number(process.env.E2E_CONCURRENT_PLAYERS ?? "10");
export const STRESS_ITERATIONS = Number(process.env.E2E_STRESS_ITERATIONS ?? "3");

export function campaignPathFor(slug: string, segment: string): string {
  const normalized = segment.startsWith("/") ? segment : `/${segment}`;
  return `${API_URL}/campaigns/${slug}${normalized}`;
}

export function campaignPath(segment: string): string {
  return campaignPathFor(CAMPAIGN_SLUG, segment);
}

export function playerUrl(): string {
  return `${BASE_URL}/c/${CAMPAIGN_SLUG}`;
}
