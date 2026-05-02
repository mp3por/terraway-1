/**
 * Anonymous → authenticated merge — anon session sets profile name, login merges into confirmed target user.
 */

import { randomUUID } from "crypto";

import { test, expect } from "@playwright/test";
import { loginViaUi } from "../../helpers/test_browser_auth";
import { createTestDbClient } from "../../helpers/test_db_client";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser } from "../../helpers/test_user";

const adminClient = createTestAdminClient();
const db = createTestDbClient({ adminClient });
const LOCALE = "en";

test.describe("Auth: anonymous → registered merge", () => {
  test("anonymous profile fullName merges into target on login; anon auth user deleted; merge_tokens cleared", async ({ page }) => {
    test.setTimeout(90_000);
    const mergedFullName = `E2E Anon Merge ${randomUUID()}`;
    const { user: targetUser, cleanup } = await createTestUser({ adminClient });

    try {
      await page.goto(`/${LOCALE}`);
      await expect(page.getByTestId("anonymous-banner")).toBeVisible({ timeout: 30_000 });

      await page.goto(`/${LOCALE}/profile`);
      await expect(page.getByTestId("profile-card")).toBeVisible();
      await expect(page.getByTestId("anonymous-badge")).toBeVisible();

      await page.getByTestId("profile-form-field-fullName").fill(mergedFullName);
      await page.getByTestId("profile-save-button").click();
      await expect(page.getByTestId("profile-save-button")).toHaveAttribute("aria-busy", "false");

      await expect.poll(async () => await db.getProfileByFullName({ fullName: mergedFullName }), { timeout: 15_000 }).not.toBeNull();
      const anonProfile = await db.getProfileByFullName({ fullName: mergedFullName });
      expect(anonProfile).not.toBeNull();
      const anonymousUserId = anonProfile!.id;

      expect(anonymousUserId).not.toBe(targetUser.id);

      await loginViaUi(page, { email: targetUser.email, password: targetUser.password, locale: LOCALE });

      await expect(page.getByTestId("profile-card")).toBeVisible();
      await expect(page.getByTestId("anonymous-badge")).toBeHidden();

      await expect.poll(async () => (await db.getProfileByUserId(targetUser.id))?.full_name ?? null, { timeout: 20_000 }).toBe(mergedFullName);

      await page.reload();
      await expect(page.getByTestId("profile-card")).toBeVisible({ timeout: 30_000 });
      await expect.poll(async () => await page.getByTestId("profile-form-field-fullName").inputValue(), { timeout: 15_000 }).toBe(mergedFullName);

      const targetDbProfile = await db.getProfileByUserId(targetUser.id);
      expect(targetDbProfile).not.toBeNull();
      expect(targetDbProfile!.full_name).toBe(mergedFullName);

      const { data: anonAuthAfterMerge } = await adminClient.auth.admin.getUserById(anonymousUserId);
      expect(anonAuthAfterMerge.user).toBeNull();

      expect(await db.getMergeTokensByAnonymousUserId(anonymousUserId)).toHaveLength(0);
    } finally {
      await cleanup();
    }
  });
});
