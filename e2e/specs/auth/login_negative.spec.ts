/**
 * Login negative paths — client validation surface and credential error.
 */

import { test, expect } from "@playwright/test";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

const adminClient = createTestAdminClient();
const LOCALE = "en";
const LOGIN_PATH = `/${LOCALE}/login`;

test.describe("Auth: login negative (P1)", () => {
  test("invalid email keeps URL and shows email field error", async ({ page }) => {
    await page.goto(LOGIN_PATH);
    await page.getByTestId("login-form-2-form-field-email").fill("not-an-email");
    await page.getByTestId("login-form-2-form-field-password").fill("anything");
    await page.getByTestId("login-button").click();

    await expect(page).toHaveURL((url) => new URL(url).pathname.replace(/\/$/, "") === LOGIN_PATH);
    const message = page.getByTestId("form-message-email");
    await expect(message).toBeVisible();
    await expect(message).toHaveAttribute("data-has-error", "true");
  });

  test("wrong password shows login-form-2-error; URL stays", async ({ page }) => {
    test.setTimeout(60_000);
    const { user, cleanup } = await createTestUser({ adminClient });
    try {
      await page.goto(LOGIN_PATH);
      await page.getByTestId("login-form-2-form-field-email").fill(user.email);
      await page.getByTestId("login-form-2-form-field-password").fill("DefinitelyWrongPass999!");
      await page.getByTestId("login-button").click();

      await expect(page).toHaveURL((url) => new URL(url).pathname.replace(/\/$/, "") === LOGIN_PATH);
      await expect(page.getByTestId("login-form-2-error")).toBeVisible();
    } finally {
      await cleanup();
    }
  });
});
