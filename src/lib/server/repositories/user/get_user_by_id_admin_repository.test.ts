/// <reference types="vitest/globals" />
/**
 * getUserByIdAdminRepository Tests
 *
 * Tests the repository that gets a user by ID via auth.admin.getUserById.
 * Mocks the Supabase admin client. Verifies:
 * - Returns AuthUser domain instance on success
 * - Throws NotFoundError when data.user is null
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { NotFoundError } from "@shared/errors/not_found_error";
import { ValidationError } from "@shared/errors/validation_error";
import { getUserByIdAdminRepository } from "./get_user_by_id_admin_repository";

const validSupabaseUser = {
  id: "user-1",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2024-06-01T12:00:00Z",
  email: "admin@example.com",
};

function makeMockAdminClient({ user = validSupabaseUser, error = null }: { user?: unknown; error?: unknown } = {}) {
  const getUserById = vi.fn().mockResolvedValue({ data: { user }, error });
  return { auth: { admin: { getUserById } }, getUserById };
}

describe("getUserByIdAdminRepository", () => {
  it("returns an AuthUser domain instance on success", async () => {
    const mock = makeMockAdminClient();
    const result = await getUserByIdAdminRepository({
      userId: "user-1",
      adminClient: mock as never,
    });
    expect(result).toBeInstanceOf(AuthUser);
    expect(result.id).toBe("user-1");
    expect(result.email).toBe("admin@example.com");
    expect(mock.getUserById).toHaveBeenCalledWith("user-1");
  });

  it("throws NotFoundError when data.user is null", async () => {
    const mock = makeMockAdminClient({ user: null });
    await expect(getUserByIdAdminRepository({ userId: "missing", adminClient: mock as never })).rejects.toThrow(NotFoundError);
  });

  it("throws on Supabase error", async () => {
    const mock = makeMockAdminClient({ error: new Error("Auth error") });
    await expect(getUserByIdAdminRepository({ userId: "user-1", adminClient: mock as never })).rejects.toThrow("Auth error");
  });

  it("throws ValidationError for empty userId", async () => {
    const mock = makeMockAdminClient();
    await expect(getUserByIdAdminRepository({ userId: "", adminClient: mock as never })).rejects.toThrow(ValidationError);
  });
});
