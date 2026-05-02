/// <reference types="vitest/globals" />
/**
 * deleteUserScopedDataAdminProvider Tests
 *
 * Tests the provider that deletes storage objects for a user.
 * Best-effort: catches and ignores errors. Verifies:
 * - Lists files in each bucket for the user
 * - Removes files if found
 * - Ignores list errors (best-effort)
 * - Ignores remove errors (best-effort)
 * - Throws ValidationError on invalid params (validation happens before best-effort)
 */
import { ValidationError } from "@shared/errors/validation_error";
import { deleteUserScopedDataAdminProvider } from "./delete_user_scoped_data_admin_provider";

function makeMockAdminClient({
  files = [{ name: "avatar.jpg" }],
  listError = null,
  removeError = null,
}: {
  files?: { name: string }[];
  listError?: unknown;
  removeError?: unknown;
} = {}) {
  const remove = vi.fn().mockResolvedValue({ error: removeError });
  const list = vi.fn().mockResolvedValue({ data: files, error: listError });
  const from = vi.fn().mockReturnValue({ list, remove });
  return { storage: { from }, from, list, remove };
}

describe("deleteUserScopedDataAdminProvider", () => {
  it("lists files and removes them for each bucket", async () => {
    const mock = makeMockAdminClient();
    await deleteUserScopedDataAdminProvider({
      adminClient: mock as never,
      userId: "user-1",
    });
    expect(mock.from).toHaveBeenCalledWith("avatars");
    expect(mock.list).toHaveBeenCalledWith("user-1");
    expect(mock.remove).toHaveBeenCalledWith(["user-1/avatar.jpg"]);
  });

  it("does not call remove when file list is empty", async () => {
    const mock = makeMockAdminClient({ files: [] });
    await deleteUserScopedDataAdminProvider({
      adminClient: mock as never,
      userId: "user-1",
    });
    expect(mock.remove).not.toHaveBeenCalled();
  });

  it("ignores list errors (best-effort, does not throw)", async () => {
    const mock = makeMockAdminClient({ listError: new Error("List error") });
    await expect(deleteUserScopedDataAdminProvider({ adminClient: mock as never, userId: "user-1" })).resolves.toBeUndefined();
    expect(mock.remove).not.toHaveBeenCalled();
  });

  it("ignores remove errors (best-effort, does not throw)", async () => {
    const mock = makeMockAdminClient({ removeError: new Error("Remove error") });
    await expect(deleteUserScopedDataAdminProvider({ adminClient: mock as never, userId: "user-1" })).resolves.toBeUndefined();
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(deleteUserScopedDataAdminProvider({ adminClient: null, userId: "" } as never)).rejects.toThrow(ValidationError);
  });
});
