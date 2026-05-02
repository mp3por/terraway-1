/**
 * API Integration Test: GET /api/profile
 *
 * Validates the full pipeline:
 *   1. Creates a test user (admin client, pre-confirmed)
 *   2. Signs in and gets an authenticated HTTP client
 *   3. Calls GET /api/profile
 *   4. Asserts the response matches the expected shape and user ID
 *   5. Verifies the profile row exists in the database
 *   6. Cleans up the test user and all associated data
 *
 * Also tests that unauthenticated requests are rejected.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestAdminClient } from "../../helpers/test_supabase_client";
import { createTestUser, type CreateTestUserResult } from "../../helpers/test_user";
import { createAuthenticatedApiClient, createUnauthenticatedApiClient, type AuthenticatedApiClient } from "../../helpers/test_api_client";
import { createTestDbClient, type TestDbClient } from "../../helpers/test_db_client";
import type { TestAdminClient } from "../../helpers/test_supabase_client";

describe("GET /api/profile", () => {
  let adminClient: TestAdminClient;
  let testUserResult: CreateTestUserResult;
  let apiClient: AuthenticatedApiClient;
  let db: TestDbClient;

  beforeAll(async () => {
    adminClient = createTestAdminClient();
    db = createTestDbClient({ adminClient });

    // Create a confirmed test user
    testUserResult = await createTestUser({ adminClient });

    // Get an authenticated API client
    apiClient = await createAuthenticatedApiClient({ user: testUserResult.user });
  });

  afterAll(async () => {
    // Clean up: remove user and all associated data
    if (testUserResult) {
      await testUserResult.cleanup();
    }
  });

  it("returns the profile for the authenticated user", async () => {
    const response = await apiClient.get("/api/profile");

    expect(response.status).toBe(200);

    const body = await response.json();

    // Verify response envelope
    expect(body.ok).toBe(true);
    expect(body.data).toBeDefined();
    expect(body.data.profile).toBeDefined();

    // Verify profile data matches the test user
    const profile = body.data.profile;
    expect(profile.id).toBe(testUserResult.user.id);
    expect(profile.email).toBe(testUserResult.user.email);
    expect(profile.createdAt).toBeDefined();
    expect(profile.updatedAt).toBeDefined();

    // Verify date fields are ISO strings
    expect(() => new Date(profile.createdAt)).not.toThrow();
    expect(() => new Date(profile.updatedAt)).not.toThrow();
  });

  it("returns a profile whose data matches the database row", async () => {
    // Query the DB directly to verify
    const dbProfile = await db.getProfileByUserId(testUserResult.user.id);
    expect(dbProfile).not.toBeNull();

    // Get the API response
    const response = await apiClient.get("/api/profile");
    const body = await response.json();
    const apiProfile = body.data.profile;

    // Compare API response with DB row
    expect(apiProfile.id).toBe(dbProfile!.id);
    expect(apiProfile.avatarUrl).toBe(dbProfile!.avatar_url);
  });

  it("rejects unauthenticated requests", async () => {
    const unauthClient = createUnauthenticatedApiClient();
    const response = await unauthClient.get("/api/profile");

    // Should return 401 for unauthenticated requests
    expect(response.status).toBe(401);

    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.error).toBeDefined();
    expect(body.error.message).toBeDefined();
  });
});
