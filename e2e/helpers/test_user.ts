/**
 * Test User Helpers
 *
 * Create and clean up test users for E2E and API integration tests.
 * Each test creates its own unique user (test-{uuid}@test.foodobox.com)
 * to enable parallel test execution without conflicts.
 *
 * Uses admin.createUser with email_confirm: true so the user is immediately
 * usable without email verification. The existing handle_new_user database
 * trigger automatically creates the profiles row.
 *
 * Cleanup uses deleteUserAdminService which handles:
 * 1. Deleting storage objects (avatars, etc.)
 * 2. Deleting the auth user (profile and merge_tokens cascade via FK)
 */

import { randomUUID } from "crypto";
import { deleteUserAdminService } from "@server/services/user/delete_user_admin_service";
import type { TestAdminClient } from "./test_supabase_client";

const DEFAULT_PASSWORD = "TestPassword123!";

export type TestUser = {
  id: string;
  email: string;
  password: string;
};

export type CreateTestUserResult = {
  user: TestUser;
  cleanup: () => Promise<void>;
};

/**
 * Creates a confirmed test user with a unique email address.
 * Returns the user details and a cleanup function that removes all associated data.
 */
export async function createTestUser(params: { adminClient: TestAdminClient; password?: string }): Promise<CreateTestUserResult> {
  const { adminClient, password = DEFAULT_PASSWORD } = params;
  const email = `test-${randomUUID()}@test.foodobox.com`;

  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    throw new Error(`Failed to create test user: ${error.message}`);
  }

  if (!data.user) {
    throw new Error("Failed to create test user: no user returned");
  }

  const user: TestUser = {
    id: data.user.id,
    email,
    password,
  };

  const cleanup = async () => {
    await deleteUserAdminService({
      adminClient,
      userId: user.id,
    });
  };

  return { user, cleanup };
}
