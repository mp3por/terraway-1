/**
 * E2E: Trader signs in with email/password and reaches profile page
 *
 * Journey from authentication_feature.md:
 * "Trader signs in with email/password and reaches profile page"
 * navigate to login → enter valid credentials → submit → land on profile page
 *
 * Also covers the wrong-credentials case: submit invalid password → inline error shown.
 */

import { test, expect } from "@playwright/test";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

test.describe("Trader sign-in", () => {
  const adminClient = createTestAdminClient();

  test("signs in with valid credentials and lands on profile page", async ({ page }) => {
    const { user, cleanup } = await createTestUser({ adminClient });

    try {
      await page.goto("/bg/login");

      await page.getByTestId("login-form-fields-field-email").fill(user.email);
      await page.getByTestId("login-form-fields-field-password").fill(user.password);
      await page.getByTestId("login-submit-button").click();

      await page.waitForURL("**/profile");
      expect(page.url()).toContain("/profile");
    } finally {
      await cleanup();
    }
  });

  test("shows inline error on wrong credentials without navigating away", async ({ page }) => {
    const { user, cleanup } = await createTestUser({ adminClient });

    try {
      await page.goto("/bg/login");

      await page.getByTestId("login-form-fields-field-email").fill(user.email);
      await page.getByTestId("login-form-fields-field-password").fill("wrong-password");
      await page.getByTestId("login-submit-button").click();

      await expect(page.getByTestId("login-error")).toBeVisible();
      expect(page.url()).toContain("/login");
    } finally {
      await cleanup();
    }
  });
});
