/**
 * E2E: Unauthenticated user is redirected to login
 *
 * Journey from authentication_feature.md:
 * "Unauthenticated user is redirected to login"
 * navigate to a protected route without a session → redirected to login page
 *
 * Verifies locale is preserved in the redirect and no infinite loop occurs.
 */

import { test, expect } from "@playwright/test";

test.describe("Auth guard redirect", () => {
  test("redirects /bg/profile to /bg/login when unauthenticated", async ({ page }) => {
    await page.goto("/bg/profile");
    await page.waitForURL("**/login");
    expect(page.url()).toContain("/bg/login");
  });

  test("redirects /en/profile to /en/login when unauthenticated", async ({ page }) => {
    await page.goto("/en/profile");
    await page.waitForURL("**/login");
    expect(page.url()).toContain("/en/login");
  });

  test("login page is accessible without a session (no redirect loop)", async ({ page }) => {
    await page.goto("/bg/login");
    // Page should load and stay on /login — no redirect
    expect(page.url()).toContain("/bg/login");
    await expect(page.getByTestId("login-form")).toBeVisible();
  });
});
