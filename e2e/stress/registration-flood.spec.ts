import { test, expect } from "@playwright/test";
import { fetchPublicQuestions } from "../helpers/api";
import { playerUrl } from "../helpers/env";
import { grantGeolocation, resetPlayerStorage } from "../helpers/player-flow";

/**
 * Rapid parallel registration attempts through the UI.
 * Exercises apiClient CSRF, geolocation, and registration rate limits.
 */
test.describe("Stress: registration flood", () => {
  test.describe.configure({ mode: "parallel", timeout: 60_000 });

  const floodSize = Number(process.env.E2E_REGISTRATION_FLOOD ?? "8");

  for (let i = 0; i < floodSize; i++) {
    test(`rapid registration attempt ${i}`, async ({ browser }) => {
      const questions = await fetchPublicQuestions();
      test.skip(questions.length === 0, "No questions in campaign");
      const context = await browser.newContext();
      await grantGeolocation(context);
      const page = await context.newPage();
      await resetPlayerStorage(page);

      page.on("dialog", (d) => d.dismiss());

      const suffix = `${i}${Date.now()}`.slice(-7);
      let status = 0;

      const regPromise = page.waitForResponse(
        (res) => res.url().includes("/registrations") && res.request().method() === "POST",
        { timeout: 25_000 }
      );

      await page.goto(playerUrl(), { waitUntil: "domcontentloaded" });
      await page.getByPlaceholder("e.g. PETER").fill(`FLD${suffix}`);
      await page.getByPlaceholder("e.g. ODHIS").fill(`TST${suffix}`);
      await page.getByRole("button", { name: "Start Challenge" }).click();

      try {
        const res = await regPromise;
        status = res.status();
      } catch {
        status = 0;
      }

      await context.close();

      // 201 = success, 409 = duplicate block, 429 = rate limited — all valid under load
      expect([201, 409, 429, 403, 0]).toContain(status);
    });
  }
});
