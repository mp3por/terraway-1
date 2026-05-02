/**
 * Playwright configuration for E2E browser tests.
 *
 * - Base URL: http://localhost:3001 (test app)
 * - globalSetup: resets the test DB, builds, and starts the app on port 3001
 *   (shared with Vitest API tests via e2e/global_setup.ts)
 * - Tests live under e2e/specs/
 * - Env vars for the test runner are loaded via dotenv-cli in the npm script (npm run test:e2e)
 * - Env vars for Next.js build/serve come from NODE_ENV=test loading .env.test.local natively
 */

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./specs",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: "list",

  globalSetup: "./playwright_global_setup.ts",

  use: {
    baseURL: "http://localhost:3001",
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
