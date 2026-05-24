import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, E2E_PROFILE } from "./e2e/helpers/env";

const isStress = E2E_PROFILE === "stress" || E2E_PROFILE === "load";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: isStress ? undefined : process.env.CI ? 2 : 4,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "e2e-results/html" }],
    ["json", { outputFile: "e2e-results/results.json" }],
  ],
  outputDir: "e2e-results/test-output",
  timeout: isStress ? 120_000 : 90_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [
    {
      name: "integration",
      testMatch: /integration\/.*\.spec\.ts/,
    },
    {
      name: "stress",
      testMatch: /stress\/.*\.spec\.ts/,
      fullyParallel: true,
    },
  ],
});
