/// <reference types="vitest/globals" />
/**
 * updateUserByIdAdminRepository Tests
 *
 * Tests the repository that updates a user by ID via auth.admin.updateUserById.
 * Mocks the Supabase admin client. Verifies:
 * - Calls auth.admin.updateUserById with the correct userId and attributes
 * - Maps data field to user_metadata in admin attributes
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";
import { ValidationError } from "@shared/errors/validation_error";
import { updateUserByIdAdminRepository } from "./update_user_by_id_admin_repository";

function makeMockAdminClient({ error = null }: { error?: unknown } = {}) {
  const updateUserById = vi.fn().mockResolvedValue({ error });
  return { auth: { admin: { updateUserById } }, updateUserById };
}

const writeData = new AuthUserWrite({ email: "new@example.com", data: { name: "Updated" } });

describe("updateUserByIdAdminRepository", () => {
  it("calls auth.admin.updateUserById with correct userId and attributes", async () => {
    const mock = makeMockAdminClient();
    const result = await updateUserByIdAdminRepository({
      userId: "user-1",
      data: writeData,
      adminClient: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.updateUserById).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        email: "new@example.com",
        user_metadata: { name: "Updated" },
      })
    );
  });

  it("throws on Supabase error", async () => {
    const mock = makeMockAdminClient({ error: new Error("Auth error") });
    await expect(updateUserByIdAdminRepository({ userId: "user-1", data: writeData, adminClient: mock as never })).rejects.toThrow("Auth error");
  });

  it("throws ValidationError for empty userId", async () => {
    const mock = makeMockAdminClient();
    await expect(updateUserByIdAdminRepository({ userId: "", data: writeData, adminClient: mock as never })).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for null params", async () => {
    await expect(updateUserByIdAdminRepository({ userId: null, data: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
