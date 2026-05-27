import type { BrowserContext, Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { GEO_INSIDE, playerUrl } from "./env";

export interface PlayerFlowResult {
  registered: boolean;
  submitted: boolean;
  spun: boolean;
  prizeName?: string;
  durationMs: number;
  error?: string;
}

export interface PlayerFlowOptions {
  firstName: string;
  lastName: string;
  correctAnswers: number[];
}

export async function resetPlayerStorage(page: Page): Promise<void> {
  await page.addInitScript(() => {
    for (const key of [
      "steam_challenge_completed",
      "steam_spin_token",
      "steam_spin_display",
      "steam_session_id",
      "steam_session_expiry",
      "steam_campaign_slug",
      "steam_challenge_progress",
    ]) {
      sessionStorage.removeItem(key);
    }
    localStorage.removeItem("steam_device_id");
  });
}

export async function grantGeolocation(context: BrowserContext): Promise<void> {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(GEO_INSIDE);
}

export async function runPlayerFlow(page: Page, options: PlayerFlowOptions): Promise<PlayerFlowResult> {
  const started = Date.now();
  const result: PlayerFlowResult = {
    registered: false,
    submitted: false,
    spun: false,
    durationMs: 0,
  };

  page.on("dialog", (dialog) => dialog.dismiss());

  const registrationResponse = page.waitForResponse(
    (res) => res.url().includes("/registrations") && res.request().method() === "POST",
    { timeout: 30_000 }
  );

  await page.goto(playerUrl(), { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "Rider Details" })).toBeVisible({
    timeout: 30_000,
  });

  await page.getByPlaceholder("e.g. PETER").fill(options.firstName);
  await page.getByPlaceholder("e.g. ODHIS").fill(options.lastName);
  await page.getByRole("button", { name: "Start Challenge" }).click();

  const regRes = await registrationResponse;
  if (!regRes.ok()) {
    result.error = `Registration failed: ${regRes.status()}`;
    result.durationMs = Date.now() - started;
    return result;
  }
  result.registered = true;

  await expect(page.getByText(/^Question 1$/)).toBeVisible({ timeout: 15_000 });

  const questionCount = options.correctAnswers.length;
  for (let i = 0; i < questionCount; i++) {
    const answerIndex = options.correctAnswers[i] ?? 0;
    const letter = String.fromCharCode(65 + answerIndex);
    await page.getByRole("button", { name: new RegExp(`^${letter}\\s`) }).first().click();

    const isLast = i === questionCount - 1;
    await page.getByRole("button", { name: isLast ? "Finish & Spin" : "Next Question" }).click();
  }

  const submissionResponse = page.waitForResponse(
    (res) => res.url().includes("/submissions") && res.request().method() === "POST",
    { timeout: 30_000 }
  );

  const subRes = await submissionResponse;
  if (!subRes.ok()) {
    result.error = `Submission failed: ${subRes.status()}`;
    result.durationMs = Date.now() - started;
    return result;
  }
  result.submitted = true;

  const subJson = (await subRes.json()) as {
    data?: { spinToken?: string; percentage?: number };
  };

  if (!subJson.data?.spinToken) {
    result.error = `No spin token (score ${subJson.data?.percentage ?? "?"}%)`;
    result.durationMs = Date.now() - started;
    return result;
  }

  await expect(page).toHaveURL(/\/spin/, { timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Spin Wheel to Get Some Goodies" })).toBeVisible({ timeout: 20_000 });

  const spinResponse = page.waitForResponse(
    (res) => res.url().includes("/spin") && res.request().method() === "POST",
    { timeout: 30_000 }
  );

  await page.getByRole("button", { name: "Spin Wheel to Get Some Goodies" }).click();

  const spinRes = await spinResponse;
  if (!spinRes.ok()) {
    result.error = `Spin failed: ${spinRes.status()}`;
    result.durationMs = Date.now() - started;
    return result;
  }

  result.spun = true;
  const spinJson = (await spinRes.json()) as { data?: { prize?: { name?: string } } };
  result.prizeName = spinJson.data?.prize?.name;

  await expect(page.getByText(/Congratulations!|So Close!/)).toBeVisible({ timeout: 20_000 });

  result.durationMs = Date.now() - started;
  return result;
}
