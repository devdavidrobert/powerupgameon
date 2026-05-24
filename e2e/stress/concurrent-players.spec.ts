import { test, expect } from "@playwright/test";
import { resolveCorrectAnswers } from "../helpers/api";
import {
  E2E_PROFILE,
  STRESS_CONCURRENT_PLAYERS,
  STRESS_ITERATIONS,
} from "../helpers/env";
import { grantGeolocation, resetPlayerStorage, runPlayerFlow } from "../helpers/player-flow";

const isStressProfile = E2E_PROFILE === "stress" || E2E_PROFILE === "load";
const concurrentPlayers = isStressProfile ? STRESS_CONCURRENT_PLAYERS : Math.min(3, STRESS_CONCURRENT_PLAYERS);
const iterations = isStressProfile ? STRESS_ITERATIONS : 1;

test.describe("Stress: concurrent player workflows", () => {
  test.describe.configure({ mode: "parallel", timeout: 120_000 });

  let correctAnswers: number[] = [];

  test.beforeAll(async () => {
    correctAnswers = await resolveCorrectAnswers();
  });

  for (let iter = 0; iter < iterations; iter++) {
    for (let player = 0; player < concurrentPlayers; player++) {
      test(`player ${iter}-${player} completes register → spin`, async ({ browser }) => {
        test.skip(correctAnswers.length === 0, "No questions in campaign");

        const context = await browser.newContext();
        await grantGeolocation(context);
        const page = await context.newPage();
        await resetPlayerStorage(page);

        const unique = `${iter}${player}${Date.now()}`.slice(-8);
        const result = await runPlayerFlow(page, {
          firstName: `ST${unique}`,
          lastName: `VU${unique}`,
          correctAnswers,
        });

        await context.close();

        expect(result.registered, `reg: ${result.error}`).toBe(true);
        expect(result.submitted, `sub: ${result.error}`).toBe(true);
        expect(result.spun, `spin: ${result.error}`).toBe(true);
      });
    }
  }
});

test.describe("Stress: throughput summary", () => {
  test("reports aggregate timing for a single full flow", async ({ context, page }) => {
    const correctAnswers = await resolveCorrectAnswers();
    test.skip(correctAnswers.length === 0, "No questions");

    await grantGeolocation(context);
    await resetPlayerStorage(page);

    const suffix = `${Date.now()}`.slice(-6);
    const result = await runPlayerFlow(page, {
      firstName: `BENCH${suffix}`,
      lastName: `ONE${suffix}`,
      correctAnswers,
    });

    expect(result.durationMs).toBeGreaterThan(0);
    expect(result.spun).toBe(true);

    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        event: "e2e_flow_benchmark",
        durationMs: result.durationMs,
        prize: result.prizeName,
      })
    );
  });
});
