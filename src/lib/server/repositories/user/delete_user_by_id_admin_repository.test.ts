/// <reference types="vitest/globals" />
/**
 * deleteUserByIdAdminRepository Tests
 *
 * Tests the repository that deletes a user via auth.admin.deleteUser.
 * Mocks the Supabase admin client. Verifies:
 * - Calls auth.admin.deleteUser with the correct userId
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";
import { deleteUserByIdAdminRepository } from "./delete_user_by_id_admin_repository";

function makeMockAdminClient({ error = null }: { error?: unknown } = {}) {
  const deleteUser = vi.fn().mockResolvedValue({ error });
  return { auth: { admin: { deleteUser } }, deleteUser };
}

describe("deleteUserByIdAdminRepository", () => {
  it("calls auth.admin.deleteUser with the correct userId", async () => {
    const mock = makeMockAdminClient();
    const result = await deleteUserByIdAdminRepository({
      userId: "user-1",
      adminClient: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.deleteUser).toHaveBeenCalledWith("user-1");
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockAdminClient({ error: new Error("Auth error") });
    await expect(deleteUserByIdAdminRepository({ userId: "user-1", adminClient: mock as never })).rejects.toThrow("Auth error");
  });

  it("throws ValidationError for empty userId", async () => {
    const mock = makeMockAdminClient();
    await expect(deleteUserByIdAdminRepository({ userId: "", adminClient: mock as never })).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for null params", async () => {
    await expect(deleteUserByIdAdminRepository({ userId: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
