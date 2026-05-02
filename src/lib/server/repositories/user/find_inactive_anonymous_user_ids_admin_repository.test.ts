/// <reference types="vitest/globals" />
/**
 * findInactiveAnonymousUserIdsAdminRepository Tests
 *
 * Tests the repository that calls the get_inactive_anonymous_user_ids RPC.
 * Mocks the Supabase admin client. Verifies:
 * - Calls rpc with the correct function name
 * - Returns string array on success
 * - Returns empty array when data is null
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";
import { findInactiveAnonymousUserIdsAdminRepository } from "./find_inactive_anonymous_user_ids_admin_repository";

function makeMockAdminClient({ data = ["id-1", "id-2"], error = null }: { data?: unknown; error?: unknown } = {}) {
  const rpc = vi.fn().mockResolvedValue({ data, error });
  return { rpc };
}

describe("findInactiveAnonymousUserIdsAdminRepository", () => {
  it("calls rpc with get_inactive_anonymous_user_ids and returns ids", async () => {
    const mock = makeMockAdminClient();
    const result = await findInactiveAnonymousUserIdsAdminRepository({
      adminClient: mock as never,
    });
    expect(result).toEqual(["id-1", "id-2"]);
    expect(mock.rpc).toHaveBeenCalledWith("get_inactive_anonymous_user_ids");
  });

  it("returns empty array when data is null", async () => {
    const mock = makeMockAdminClient({ data: null });
    const result = await findInactiveAnonymousUserIdsAdminRepository({
      adminClient: mock as never,
    });
    expect(result).toEqual([]);
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockAdminClient({ data: null, error: new Error("RPC error") });
    await expect(findInactiveAnonymousUserIdsAdminRepository({ adminClient: mock as never })).rejects.toThrow("RPC error");
  });

  it("throws ValidationError for null adminClient", async () => {
    await expect(findInactiveAnonymousUserIdsAdminRepository({ adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
