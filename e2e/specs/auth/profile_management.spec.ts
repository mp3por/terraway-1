/**
 * Profile management journey — update display name, upload avatar, reload, verify UI + DB.
 */

import path from "node:path";

import { test, expect } from "@playwright/test";
import { loginViaUi } from "../../helpers/test_browser_auth";
import { createTestDbClient } from "../../helpers/test_db_client";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

const adminClient = createTestAdminClient();
const db = createTestDbClient({ adminClient });
const LOCALE = "en";
const AVATAR_FIXTURE = path.join(process.cwd(), "e2e/fixtures/avatar.png");

test.describe("Auth: profile management", () => {
  test("persists display name and avatar after reload", async ({ page }) => {
    test.setTimeout(60_000);
    const newFullName = "E2E Profile User";
    const { user, cleanup } = await createTestUser({ adminClient });
    try {
      await loginViaUi(page, { email: user.email, password: user.password, locale: LOCALE });
      await expect(page.getByTestId("profile-card")).toBeVisible();

      await expect(page.getByTestId("profile-form-field-fullName")).toHaveValue("");

      await page.getByTestId("profile-form-field-fullName").fill(newFullName);
      await page.getByTestId("profile-save-button").click();
      await expect(page.getByTestId("profile-save-button")).toHaveAttribute("aria-busy", "false");

      const avatarImg = page.getByTestId("avatar-display").locator("img");
      const srcBeforeUpload = (await avatarImg.count()) > 0 ? await avatarImg.getAttribute("src") : null;

      await page.getByTestId("avatar-file-input-input").setInputFiles(AVATAR_FIXTURE);

      await expect
        .poll(async () => {
          const src = await avatarImg.getAttribute("src");
          return Boolean(src && src.length > 0 && src !== srcBeforeUpload);
        })
        .toBe(true);

      await page.reload();
      await expect(page.getByTestId("profile-card")).toBeVisible();
      await expect(page.getByTestId("profile-form-field-fullName")).toHaveValue(newFullName);

      await expect
        .poll(async () => {
          const src = await page.getByTestId("avatar-display").locator("img").getAttribute("src");
          return Boolean(src && src.length > 0);
        })
        .toBe(true);

      const dbProfile = await db.getProfileByUserId(user.id);
      expect(dbProfile).not.toBeNull();
      expect(dbProfile!.full_name).toBe(newFullName);
      expect(dbProfile!.avatar_url).toBeTruthy();
    } finally {
      await cleanup();
    }
  });
});
