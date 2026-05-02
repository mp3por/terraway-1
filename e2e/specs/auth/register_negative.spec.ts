/**
 * Registration negative paths — client validation surfaces.
 */

import { test, expect } from "@playwright/test";

const LOCALE = "en";
const REGISTER_PATH = `/${LOCALE}/register`;

test.describe("Auth: register negative (P1)", () => {
  test("empty full name keeps URL and shows validation message", async ({ page }) => {
    await page.goto(REGISTER_PATH);
    await expect(page.getByTestId("anonymous-banner")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("register-form-2-form-field-fullName").clear();
    await page.getByTestId("register-form-2-form-field-email").fill("valid@test.foodobox.com");
    await page.getByTestId("register-button").click();

    await expect(page).toHaveURL((url) => new URL(url).pathname.replace(/\/$/, "") === REGISTER_PATH);
    const message = page.getByTestId("form-message-fullName");
    await expect(message).toBeVisible();
    await expect(message).toHaveAttribute("data-has-error", "true");
  });

  test("invalid email keeps URL and shows email field error", async ({ page }) => {
    await page.goto(REGISTER_PATH);
    await expect(page.getByTestId("anonymous-banner")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("register-form-2-form-field-fullName").fill("Some Name");
    await page.getByTestId("register-form-2-form-field-email").fill("not-valid-email");
    await page.getByTestId("register-button").click();

    await expect(page).toHaveURL((url) => new URL(url).pathname.replace(/\/$/, "") === REGISTER_PATH);
    const message = page.getByTestId("form-message-email");
    await expect(message).toBeVisible();
    await expect(message).toHaveAttribute("data-has-error", "true");
  });
});
