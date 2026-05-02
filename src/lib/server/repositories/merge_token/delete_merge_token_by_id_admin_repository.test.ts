/// <reference types="vitest/globals" />
/**
 * deleteMergeTokenByIdAdminRepository Tests
 *
 * Tests the repository that deletes a merge token by id.
 * Mocks the Supabase admin client chain. Verifies:
 * - Calls delete→eq with the correct id
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";
import { deleteMergeTokenByIdAdminRepository } from "./delete_merge_token_by_id_admin_repository";

function makeMockAdminClient({ error = null }: { error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ error });
  const del = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ delete: del });
  return { from, delete: del, eq };
}

describe("deleteMergeTokenByIdAdminRepository", () => {
  it("calls delete→eq with the correct id and returns void", async () => {
    const mock = makeMockAdminClient();
    const result = await deleteMergeTokenByIdAdminRepository({
      id: "mt-1",
      adminClient: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.from).toHaveBeenCalledWith("merge_tokens");
    expect(mock.delete).toHaveBeenCalled();
    expect(mock.eq).toHaveBeenCalledWith("id", "mt-1");
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockAdminClient({ error: new Error("DB error") });
    await expect(deleteMergeTokenByIdAdminRepository({ id: "mt-1", adminClient: mock as never })).rejects.toThrow("DB error");
  });

  it("throws ValidationError for empty id", async () => {
    const mock = makeMockAdminClient();
    await expect(deleteMergeTokenByIdAdminRepository({ id: "", adminClient: mock as never })).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for null params", async () => {
    await expect(deleteMergeTokenByIdAdminRepository({ id: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
