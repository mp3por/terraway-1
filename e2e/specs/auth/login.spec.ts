/**
 * Login journey — `createTestUser` (email pre-confirmed) + form submit, for `/en` and `/bg` locales.
 */

import { test, expect } from "@playwright/test";
import { loginViaUi } from "../../helpers/test_browser_auth";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

const adminClient = createTestAdminClient();

const LOCALES = ["en", "bg"] as const;

for (const locale of LOCALES) {
  test(`sign-in from /${locale}/login leads to /${locale}/profile`, async ({ page }) => {
    const { user, cleanup } = await createTestUser({ adminClient });
    try {
      await loginViaUi(page, { email: user.email, password: user.password, locale });
      await expect(page).toHaveURL((url) => new URL(url).pathname.replace(/\/$/, "") === `/${locale}/profile`);
      await expect(page.getByTestId("profile-card")).toBeVisible();
    } finally {
      await cleanup();
    }
  });
}
