import { test, expect } from "@playwright/test";
import { fetchPublicQuestions, resolveCorrectAnswers } from "../helpers/api";
import { CAMPAIGN_SLUG, playerUrl } from "../helpers/env";
import { grantGeolocation, resetPlayerStorage, runPlayerFlow } from "../helpers/player-flow";

test.describe("Public player workflow (UI → API)", () => {
  test.beforeEach(async ({ context, page }) => {
    await grantGeolocation(context);
    await resetPlayerStorage(page);
  });

  test("campaign page loads questions from API", async ({ page }) => {
    const questions = await fetchPublicQuestions();
    test.skip(questions.length === 0, "No questions in campaign — seed data first");

    await page.goto(playerUrl());
    await expect(page.getByRole("heading", { name: "Player Registration" })).toBeVisible({
      timeout: 30_000,
    });
  });

  test("register → quiz → submit → spin (full happy path)", async ({ page }) => {
    const correctAnswers = await resolveCorrectAnswers();
    test.skip(correctAnswers.length === 0, "No questions in campaign");

    const suffix = `${Date.now()}`.slice(-6);
    const result = await runPlayerFlow(page, {
      firstName: `E2E${suffix}`,
      lastName: `TEST${suffix}`,
      correctAnswers,
    });

    expect(result.registered, result.error ?? "registration").toBe(true);
    expect(result.submitted, result.error ?? "submission").toBe(true);
    expect(result.spun, result.error ?? "spin").toBe(true);
    expect(result.prizeName).toBeTruthy();
  });

  test("CSRF token is fetched before registration mutation", async ({ page }) => {
    const correctAnswers = await resolveCorrectAnswers();
    test.skip(correctAnswers.length === 0, "No questions");

    const csrfSeen: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/csrf-token")) {
        csrfSeen.push(req.url());
      }
    });

    const suffix = `${Date.now()}`.slice(-6);
    await runPlayerFlow(page, {
      firstName: `CSRF${suffix}`,
      lastName: `CHK${suffix}`,
      correctAnswers,
    });

    expect(csrfSeen.length).toBeGreaterThan(0);
  });

  test("stores campaign slug in sessionStorage", async ({ page }) => {
    await page.goto(playerUrl());
    await expect(page.getByRole("heading", { name: "Player Registration" })).toBeVisible({
      timeout: 30_000,
    });

    const slug = await page.evaluate(() => sessionStorage.getItem("steam_campaign_slug"));
    expect(slug).toBe(CAMPAIGN_SLUG);
  });
});
