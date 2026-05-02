/// <reference types="vitest/globals" />
/**
 * getCurrentAuthUserServerRouteRepository Tests
 *
 * Tests the repository that gets the current user via auth.getUser().
 * Mocks the Supabase server route client. Verifies:
 * - Returns AuthUser domain instance on success
 * - Throws UnauthorizedUserServerRouteError when data.user is null
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { UnauthorizedUserServerRouteError } from "@server/supabase/client_server_route";
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { ValidationError } from "@shared/errors/validation_error";
import { getCurrentAuthUserServerRouteRepository } from "./get_current_auth_user_server_route_repository";

const validSupabaseUser = {
  id: "user-1",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2024-06-01T12:00:00Z",
  email: "test@example.com",
  role: "authenticated",
};

function makeMockClient({ user = validSupabaseUser, error = null }: { user?: unknown; error?: unknown } = {}) {
  const getUser = vi.fn().mockResolvedValue({ data: { user }, error });
  return { auth: { getUser }, getUser };
}

describe("getCurrentAuthUserServerRouteRepository", () => {
  it("returns an AuthUser domain instance on success", async () => {
    const mock = makeMockClient();
    const result = await getCurrentAuthUserServerRouteRepository({
      client: mock as never,
    });
    expect(result).toBeInstanceOf(AuthUser);
    expect(result.id).toBe("user-1");
    expect(result.email).toBe("test@example.com");
    expect(mock.getUser).toHaveBeenCalled();
  });

  it("throws UnauthorizedUserServerRouteError when data.user is null", async () => {
    const mock = makeMockClient({ user: null });
    await expect(getCurrentAuthUserServerRouteRepository({ client: mock as never })).rejects.toThrow(UnauthorizedUserServerRouteError);
  });

  it("throws UnauthorizedUserServerRouteError on Supabase error", async () => {
    const mock = makeMockClient({ error: new Error("Auth session missing!") });
    await expect(getCurrentAuthUserServerRouteRepository({ client: mock as never })).rejects.toThrow(UnauthorizedUserServerRouteError);
    await expect(getCurrentAuthUserServerRouteRepository({ client: mock as never })).rejects.toThrow("Auth session missing!");
  });

  it("throws ValidationError for null client", async () => {
    await expect(getCurrentAuthUserServerRouteRepository({ client: null } as never)).rejects.toThrow(ValidationError);
  });
});
