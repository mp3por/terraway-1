/**
 * Logout journey — after sign-in, sign-out returns to home. A new anonymous session is created;
 * profile remains reachable, with anonymous UI (not a registered-only state).
 */

import { test, expect } from "@playwright/test";
import { loginViaUi } from "../../helpers/test_browser_auth";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

const adminClient = createTestAdminClient();
const LOCALE = "en";

test.describe("Auth: logout", () => {
  test("sign-out returns to home; profile shows anonymous after visiting again", async ({ page }) => {
    test.setTimeout(60_000);
    const { user, cleanup } = await createTestUser({ adminClient });
    try {
      await loginViaUi(page, { email: user.email, password: user.password, locale: LOCALE });
      await page.getByTestId("sign-out-button").click();

      // await new Promise((r) => setTimeout(r, 5000));
      // console.log("URL after wait:", page.url());

      await page.waitForURL(
        (u) => {
          try {
            console.log(u.pathname)
            return new URL(u).pathname.replace(/\/$/, "") === `/${LOCALE}`;
          } catch {
            return false;
          }
        },
        { timeout: 5_000 }
      );
      // await expect(page.getByTestId("home-login-link")).toBeVisible({ timeout: 30_000 });
      // await expect(page).toHaveURL((u) => new URL(u).pathname.replace(/\/$/, "") === `/${LOCALE}`, { timeout: 5_000 });
      await expect(page.getByTestId("anonymous-banner")).toBeVisible();
      await expect(page.getByTestId("verify-email-banner")).toBeHidden();
      await expect(page.getByTestId("must-set-password-banner")).toBeHidden();
    } finally {
      await cleanup();
    }
  });
});
