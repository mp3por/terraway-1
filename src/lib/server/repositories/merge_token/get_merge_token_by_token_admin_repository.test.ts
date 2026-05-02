/// <reference types="vitest/globals" />
/**
 * getMergeTokenByTokenAdminRepository Tests
 *
 * Tests the repository that fetches a merge token by its token value.
 * Mocks the Supabase admin client chain. Verifies:
 * - Calls select→eq→single with the correct token
 * - Returns a MergeToken domain instance on success
 * - Throws NotFoundError when error code is PGRST116
 * - Throws generic error on other Supabase errors
 * - Throws ValidationError on invalid params
 */
import { MergeToken } from "@shared/domain/merge_token/merge_token";
import { NotFoundError } from "@shared/errors/not_found_error";
import { ValidationError } from "@shared/errors/validation_error";
import { getMergeTokenByTokenAdminRepository } from "./get_merge_token_by_token_admin_repository";

const validRow = {
  id: "mt-1",
  token: "abc123",
  anonymous_user_id: "anon-1",
  created_at: "2024-01-01T00:00:00Z",
  expires_at: "2024-01-01T00:10:00Z",
};

function makeMockAdminClient({ data = validRow, error = null }: { data?: unknown; error?: unknown } = {}) {
  const single = vi.fn().mockResolvedValue({ data, error });
  const eq = vi.fn().mockReturnValue({ single });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  return { from, select, eq, single };
}

describe("getMergeTokenByTokenAdminRepository", () => {
  it("returns a MergeToken domain instance on success", async () => {
    const mock = makeMockAdminClient();
    const result = await getMergeTokenByTokenAdminRepository({
      token: "abc123",
      adminClient: mock as never,
    });
    expect(result).toBeInstanceOf(MergeToken);
    expect(result.token).toBe("abc123");
    expect(mock.from).toHaveBeenCalledWith("merge_tokens");
    expect(mock.select).toHaveBeenCalledWith("*");
    expect(mock.eq).toHaveBeenCalledWith("token", "abc123");
    expect(mock.single).toHaveBeenCalled();
  });

  it("throws NotFoundError when Supabase returns PGRST116", async () => {
    const mock = makeMockAdminClient({ data: null, error: { code: "PGRST116" } });
    await expect(getMergeTokenByTokenAdminRepository({ token: "missing", adminClient: mock as never })).rejects.toThrow(NotFoundError);
  });

  it("throws generic error on other Supabase errors", async () => {
    const mock = makeMockAdminClient({ data: null, error: new Error("DB error") });
    await expect(getMergeTokenByTokenAdminRepository({ token: "abc", adminClient: mock as never })).rejects.toThrow("DB error");
  });

  it("throws ValidationError for empty token", async () => {
    const mock = makeMockAdminClient();
    await expect(getMergeTokenByTokenAdminRepository({ token: "", adminClient: mock as never })).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for null params", async () => {
    await expect(getMergeTokenByTokenAdminRepository({ token: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
