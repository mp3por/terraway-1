/// <reference types="vitest/globals" />
/**
 * createMergeTokenAdminRepository Tests
 *
 * Tests the repository that inserts a merge token into the database.
 * Mocks the Supabase admin client chain. Verifies:
 * - Calls mergeTokenWriteToDatabaseCreate, then insert→select→single
 * - Returns a MergeToken domain instance on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { MergeToken } from "@shared/domain/merge_token/merge_token";
import { MergeTokenWrite } from "@shared/domain/merge_token/merge_token_write";
import { ValidationError } from "@shared/errors/validation_error";
import { createMergeTokenAdminRepository } from "./create_merge_token_admin_repository";

const validRow = {
  id: "mt-1",
  token: "abc123",
  anonymous_user_id: "anon-1",
  created_at: "2024-01-01T00:00:00Z",
  expires_at: "2024-01-01T00:10:00Z",
};

function makeMockAdminClient({ data = validRow, error = null }: { data?: unknown; error?: unknown } = {}) {
  const single = vi.fn().mockResolvedValue({ data, error });
  const select = vi.fn().mockReturnValue({ single });
  const insert = vi.fn().mockReturnValue({ select });
  const from = vi.fn().mockReturnValue({ insert });
  return { from, insert, select, single };
}

const now = new Date("2024-01-01T00:00:00Z");
const validWrite = new MergeTokenWrite({
  token: "abc123",
  anonymousUserId: "anon-1",
  createdAt: now,
  expiresAt: new Date("2024-01-01T00:10:00Z"),
});

describe("createMergeTokenAdminRepository", () => {
  it("inserts and returns a MergeToken domain instance", async () => {
    const mock = makeMockAdminClient();
    const result = await createMergeTokenAdminRepository({
      mergeToken: validWrite,
      adminClient: mock as never,
    });
    expect(result).toBeInstanceOf(MergeToken);
    expect(result.token).toBe("abc123");
    expect(result.anonymousUserId).toBe("anon-1");
    expect(mock.from).toHaveBeenCalledWith("merge_tokens");
    expect(mock.insert).toHaveBeenCalled();
    expect(mock.select).toHaveBeenCalled();
    expect(mock.single).toHaveBeenCalled();
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockAdminClient({ data: null, error: new Error("DB error") });
    await expect(createMergeTokenAdminRepository({ mergeToken: validWrite, adminClient: mock as never })).rejects.toThrow("DB error");
  });

  it("throws ValidationError when params are invalid", async () => {
    await expect(createMergeTokenAdminRepository({ mergeToken: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
