/// <reference types="vitest/globals" />
/**
 * deleteMergeTokensByAnonymousUserIdAdminRepository Tests
 *
 * Tests the repository that deletes all merge tokens for an anonymous user.
 * Mocks the Supabase admin client chain. Verifies:
 * - Calls delete→eq with the correct anonymous_user_id
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";
import { deleteMergeTokensByAnonymousUserIdAdminRepository } from "./delete_merge_tokens_by_anonymous_user_id_admin_repository";

function makeMockAdminClient({ error = null }: { error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ error });
  const del = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ delete: del });
  return { from, delete: del, eq };
}

describe("deleteMergeTokensByAnonymousUserIdAdminRepository", () => {
  it("calls delete→eq with the correct anonymous_user_id", async () => {
    const mock = makeMockAdminClient();
    const result = await deleteMergeTokensByAnonymousUserIdAdminRepository({
      anonymousUserId: "anon-1",
      adminClient: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.from).toHaveBeenCalledWith("merge_tokens");
    expect(mock.delete).toHaveBeenCalled();
    expect(mock.eq).toHaveBeenCalledWith("anonymous_user_id", "anon-1");
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockAdminClient({ error: new Error("DB error") });
    await expect(deleteMergeTokensByAnonymousUserIdAdminRepository({ anonymousUserId: "anon-1", adminClient: mock as never })).rejects.toThrow(
      "DB error"
    );
  });

  it("throws ValidationError for empty anonymousUserId", async () => {
    const mock = makeMockAdminClient();
    await expect(deleteMergeTokensByAnonymousUserIdAdminRepository({ anonymousUserId: "", adminClient: mock as never })).rejects.toThrow(
      ValidationError
    );
  });

  it("throws ValidationError for null params", async () => {
    await expect(deleteMergeTokensByAnonymousUserIdAdminRepository({ anonymousUserId: null, adminClient: null } as never)).rejects.toThrow(
      ValidationError
    );
  });
});
