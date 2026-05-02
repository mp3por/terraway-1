/**
 * Smoke test — proves Playwright + Next.js build + test Supabase pipeline works. No auth, no DB state. Validates that `/bg/` renders with the expected key elements.
 */

import { test, expect } from "@playwright/test";

test.describe("Smoke: home page loads", () => {
  test("loads /bg/ and shows the welcome heading and auth links", async ({ page }) => {
    const response = await page.goto("/bg/");

    expect(response?.ok()).toBe(true);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("home-login-link")).toBeVisible();
    await expect(page.getByTestId("home-register-link")).toBeVisible();
  });
});
