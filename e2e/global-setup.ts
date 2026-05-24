import { checkStackHealth, resolveCampaignSlug } from "./helpers/api";
import { BASE_URL } from "./helpers/env";

export default async function globalSetup(): Promise<void> {
  if (process.env.E2E_SKIP_HEALTH_CHECK !== "1") {
    const health = await checkStackHealth(BASE_URL);
    if (!health.ok) {
      throw new Error(
        `${health.message}\n\nStart the stack:\n` +
          `  API:      cd powerupgameon_api && cargo run\n` +
          `  Frontend: cd powerupgameon && npm run dev\n` +
          `  Tip: set RATE_LIMIT_ENABLED=false in API .env for stress runs.\n` +
          `  Skip check: E2E_SKIP_HEALTH_CHECK=1 npm run test:e2e`
      );
    }
  }

  const slug = await resolveCampaignSlug();
  process.env.CAMPAIGN_SLUG = slug;
  // eslint-disable-next-line no-console
  console.log(`E2E using campaign slug: ${slug}`);
}
