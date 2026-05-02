/**
 * Global Setup — shared between Vitest API tests and Playwright E2E tests.
 *
 * Vitest consumes `setup` / `teardown` directly via its `globalSetup` config.
 * Playwright consumes them via the thin adapter in `playwright_global_setup.ts`.
 *
 * Lifecycle:
 *   1. Reset the test Supabase database (supabase db reset --workdir supabase-test/)
 *   2. Build the Next.js app with NODE_ENV=test (loads .env.test.local, skips .env.local)
 *   3. Start the app on port 3001 with NODE_ENV=test
 *   4. Wait for the app to be ready (health check)
 *
 * Teardown:
 *   - Kill the Next.js server process
 *
 * NOTE: This module does NOT preflight port 3001. If a previous run leaked a
 * Next.js process on that port, `spawn` will fail to bind and the error will
 * surface. Fix the leak manually (e.g. `lsof -i :3001` then kill) and re-run —
 * we deliberately do not auto-recover so leaks remain visible.
 */

import { execSync, spawn, type ChildProcess } from "child_process";
import { resolve } from "path";

const PROJECT_ROOT = resolve(import.meta.dirname, "..");
const APP_PORT = 3001;
const APP_URL = `http://localhost:${APP_PORT}`;
const HEALTH_CHECK_TIMEOUT_MS = 60_000;
const HEALTH_CHECK_INTERVAL_MS = 1_000;

let appProcess: ChildProcess | null = null;

async function waitForApp(): Promise<void> {
  const start = Date.now();

  while (Date.now() - start < HEALTH_CHECK_TIMEOUT_MS) {
    try {
      const response = await fetch(APP_URL);
      if (response.ok || response.status === 307 || response.status === 308) {
        console.log(`[global_setup] App is ready on ${APP_URL}`);
        return;
      }
    } catch {
      // Not ready yet
    }
    await new Promise((r) => setTimeout(r, HEALTH_CHECK_INTERVAL_MS));
  }

  throw new Error(`[global_setup] App did not start within ${HEALTH_CHECK_TIMEOUT_MS}ms`);
}

export async function setup(): Promise<void> {
  // Step 1: Reset the test database
  console.log("[global_setup] Resetting test database...");
  execSync("npm run test:supabase:reset", {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
  });
  console.log("[global_setup] Test database reset complete.");

  // Step 2: Build the Next.js app (NODE_ENV=test baked into the npm script)
  console.log("[global_setup] Building the app...");
  execSync("npm run test:build", {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
  });
  console.log("[global_setup] Build complete.");

  // Step 3: Start the app on port 3001 (NODE_ENV=test baked into the npm script)
  console.log(`[global_setup] Starting app on port ${APP_PORT}...`);
  appProcess = spawn("npm", ["run", "test:serve"], {
    cwd: PROJECT_ROOT,
    stdio: "pipe",
  });

  appProcess.stdout?.on("data", (data: Buffer) => {
    const msg = data.toString().trim();
    if (msg) console.log(`[app] ${msg}`);
  });

  appProcess.stderr?.on("data", (data: Buffer) => {
    const msg = data.toString().trim();
    if (msg) console.error(`[app:err] ${msg}`);
  });

  appProcess.on("error", (err) => {
    console.error("[global_setup] Failed to start app:", err.message);
  });

  // Step 4: Wait for the app to respond
  await waitForApp();
}

export async function teardown(): Promise<void> {
  if (appProcess) {
    console.log("[global_setup] Stopping app...");
    appProcess.kill("SIGTERM");

    // Wait for process to exit (max 10s)
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        console.log("[global_setup] Force-killing app...");
        appProcess?.kill("SIGKILL");
        resolve();
      }, 10_000);

      appProcess?.on("exit", () => {
        clearTimeout(timeout);
        resolve();
      });
    });

    appProcess = null;
    console.log("[global_setup] App stopped.");
  }
}
