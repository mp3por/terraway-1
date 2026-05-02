/**
 * Playwright adapter for the shared global setup.
 *
 * Delegates the full lifecycle (DB reset → build → start → wait, plus teardown)
 * to e2e/global_setup.ts so Playwright and Vitest share one source of truth.
 *
 * Playwright treats the returned function as global teardown.
 */

import { setup, teardown } from "./global_setup";

export default async function globalSetup() {
  await setup();
  return async () => {
    await teardown();
  };
}
