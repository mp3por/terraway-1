/// <reference types="vitest/globals" />
/**
 * getProfileByIdServerRouteRepository Tests
 *
 * Tests the repository that fetches a profile by user id.
 * Mocks the Supabase server route client chain. Verifies:
 * - Calls select→eq→single with the correct userId
 * - Returns a Profile domain instance on success
 * - Throws NotFoundError when error code is PGRST116
 * - Throws generic error on other Supabase errors
 * - Throws ValidationError on invalid params
 */
import { Profile } from "@shared/domain/profile/profile";
import { NotFoundError } from "@shared/errors/not_found_error";
import { ValidationError } from "@shared/errors/validation_error";
import { getProfileByIdServerRouteRepository } from "./get_profile_by_id_server_route_repository";

const validRow = {
  id: "user-1",
  full_name: "John Doe",
  avatar_url: null,
  email: "john@example.com",
  needs_password: false,
  last_activity_at: null,
  created_at: "2024-06-01T12:00:00Z",
  updated_at: "2024-06-01T12:00:00Z",
};

function makeMockClient({ data = validRow, error = null }: { data?: unknown; error?: unknown } = {}) {
  const single = vi.fn().mockResolvedValue({ data, error });
  const eq = vi.fn().mockReturnValue({ single });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  return { from, select, eq, single };
}

describe("getProfileByIdServerRouteRepository", () => {
  it("returns a Profile domain instance on success", async () => {
    const mock = makeMockClient();
    const result = await getProfileByIdServerRouteRepository({
      userId: "user-1",
      client: mock as never,
    });
    expect(result).toBeInstanceOf(Profile);
    expect(result.id).toBe("user-1");
    expect(result.fullName).toBe("John Doe");
    expect(mock.from).toHaveBeenCalledWith("profiles");
    expect(mock.select).toHaveBeenCalledWith("*");
    expect(mock.eq).toHaveBeenCalledWith("id", "user-1");
  });

  it("throws NotFoundError when Supabase returns PGRST116", async () => {
    const mock = makeMockClient({ data: null, error: { code: "PGRST116" } });
    await expect(getProfileByIdServerRouteRepository({ userId: "missing", client: mock as never })).rejects.toThrow(NotFoundError);
  });

  it("throws generic error on other Supabase errors", async () => {
    const mock = makeMockClient({ data: null, error: new Error("DB error") });
    await expect(getProfileByIdServerRouteRepository({ userId: "user-1", client: mock as never })).rejects.toThrow("DB error");
  });

  it("throws ValidationError for empty userId", async () => {
    const mock = makeMockClient();
    await expect(getProfileByIdServerRouteRepository({ userId: "", client: mock as never })).rejects.toThrow(ValidationError);
  });
});
