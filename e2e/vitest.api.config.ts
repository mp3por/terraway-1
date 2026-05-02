/**
 * Vitest configuration for API integration tests.
 *
 * - Runs in Node environment (not jsdom) since tests make HTTP requests
 * - Uses the shared global_setup.ts for DB reset, build, and app lifecycle
 * - Tests live under e2e/api/
 * - Path aliases resolve via vite-tsconfig-paths (same as the main vitest.config.ts)
 * - Env vars for the test runner are loaded via dotenv-cli in the npm script (npm run test:api)
 * - Env vars for Next.js build/serve come from NODE_ENV=test loading .env.test.local natively
 */

import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    globals: true,
    include: ["e2e/api/**/*.{test,spec}.{ts,tsx}"],
    globalSetup: ["e2e/global_setup.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
