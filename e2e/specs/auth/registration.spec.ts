/**
 * Registration journey — register via UI, confirm email (Inbucket/Mailpit), assert banners + DB.
 */

import { randomUUID } from "crypto";
import { test, expect } from "@playwright/test";
import { getLatestConfirmationLink } from "../../helpers/mailpit_client";
import { createTestDbClient } from "../../helpers/test_db_client";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { deleteUserAdminService } from "@server/services/user/delete_user_admin_service";

const adminClient = createTestAdminClient();
const testDb = createTestDbClient({ adminClient });

test.describe("Auth: registration + email confirmation", () => {
  test("completes signup and email verification (banner + email_confirmed_at)", async ({ page }) => {
    const email = `test-${randomUUID()}@test.foodobox.com`;
    const fullName = "E2E Registration";
    let userId: string | null = null;
    try {
      await page.goto("/en/register");
      await expect(page.getByTestId("anonymous-banner")).toBeVisible();
      await expect(page.getByTestId("verify-email-banner")).toBeHidden();
      await expect(page.getByTestId("must-set-password-banner")).toBeHidden();
      await page.getByTestId("register-form-2-form-field-fullName").fill(fullName);
      await page.getByTestId("register-form-2-form-field-email").fill(email);
      await page.getByTestId("register-button").click();
      await page.waitForURL(
        (u) => {
          try {
            return new URL(u).pathname.replace(/\/$/, "") === "/en/profile";
          } catch {
            return false;
          }
        },
        { timeout: 30_000 }
      );

      await expect(page.getByTestId("verify-email-banner")).toBeVisible();
      await expect(page.getByTestId("anonymous-banner")).toBeHidden();
      await expect(page.getByTestId("must-set-password-banner")).toBeHidden();
      await expect
        .poll(
          async () => {
            return await testDb.getUserIdByProfileEmail(email);
          },
          { timeout: 15_000 }
        )
        .not.toBeNull();
      userId = (await testDb.getUserIdByProfileEmail(email))!;

      const confirmUrl = await getLatestConfirmationLink({ email });
      await page.goto(confirmUrl, { waitUntil: "load" });
      await expect(page.getByTestId("verify-email-banner")).toBeHidden();
      await expect(page.getByTestId("anonymous-banner")).toBeHidden();
      await expect(page.getByTestId("must-set-password-banner")).toBeVisible();

      const { data: userRow, error } = await adminClient.auth.admin.getUserById(userId);
      if (error) {
        throw new Error(error.message);
      }
      expect(userRow.user?.email_confirmed_at).toBeTruthy();
    } finally {
      if (userId != null) {
        await deleteUserAdminService({ adminClient, userId });
      }
    }
  });
});
