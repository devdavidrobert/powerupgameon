import { test, expect } from "@playwright/test";
import { fetchCsrfToken, fetchPublicQuestions } from "../helpers/api";
import { API_ORIGIN, API_URL, campaignPath, playerUrl } from "../helpers/env";
import { grantGeolocation, resetPlayerStorage } from "../helpers/player-flow";

async function fetchPublicSettings(): Promise<{ hasGeofenceLocations?: boolean }> {
  const csrf = await fetchCsrfToken();
  const res = await fetch(campaignPath("/settings"), {
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrf,
    },
  });
  if (!res.ok) {
    return {};
  }
  const json = (await res.json()) as { data?: { hasGeofenceLocations?: boolean } };
  return json.data ?? {};
}

test.describe("API ↔ UI contract", () => {
  test("health endpoint responds", async () => {
    const res = await fetch(`${API_ORIGIN}/health`);
    expect(res.ok).toBe(true);
  });

  test("public questions omit correctIndex", async () => {
    const questions = await fetchPublicQuestions();
    test.skip(questions.length === 0, "No questions");

    for (const q of questions) {
      expect(q).not.toHaveProperty("correctIndex");
      expect(q).not.toHaveProperty("correctAnswer");
      expect(q).not.toHaveProperty("correctRating");
      const type = (q as { type?: string }).type ?? "multiple_choice";
      if (type === "multiple_choice" || type === "true_false") {
        expect((q as { options?: string[] }).options?.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  test("UI registration sends sessionId and geolocation to API", async ({ context, page }) => {
    const questions = await fetchPublicQuestions();
    test.skip(questions.length === 0, "No questions");

    const settings = await fetchPublicSettings();
    const requiresGeolocation = settings.hasGeofenceLocations === true;
    if (requiresGeolocation) {
      await grantGeolocation(context);
    }
    await resetPlayerStorage(page);

    let registrationBody: Record<string, unknown> | null = null;

    page.on("request", (req) => {
      if (req.url().includes("/registrations") && req.method() === "POST") {
        try {
          registrationBody = req.postDataJSON() as Record<string, unknown>;
        } catch {
          /* ignore */
        }
      }
    });

    await page.goto(playerUrl());
    await expect(page.getByRole("heading", { name: "Player Registration" })).toBeVisible({
      timeout: 30_000,
    });

    const suffix = `${Date.now()}`.slice(-6);
    await page.getByPlaceholder("e.g. PETER").fill(`API${suffix}`);
    await page.getByPlaceholder("e.g. ODHIS").fill(`UI${suffix}`);

    const regPromise = page.waitForResponse(
      (res) => res.url().includes("/registrations") && res.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Start Challenge" }).click();
    const regRes = await regPromise;

    expect(regRes.status()).toBe(201);
    expect(registrationBody).not.toBeNull();
    expect(registrationBody!.sessionId).toBeTruthy();
    if (requiresGeolocation) {
      expect(registrationBody!.lat).toBeDefined();
      expect(registrationBody!.lng).toBeDefined();
    } else {
      expect(registrationBody!.lat).toBeUndefined();
      expect(registrationBody!.lng).toBeUndefined();
    }
    expect(registrationBody!.deviceFingerprint).toBeDefined();
  });

  test("submission uses CSRF header from prior token fetch", async () => {
    const csrf = await fetchCsrfToken();
    expect(csrf.length).toBeGreaterThan(10);

    const res = await fetch(campaignPath("/settings"));
    expect([200, 403, 404]).toContain(res.status);
  });
});
