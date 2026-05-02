/// <reference types="vitest/globals" />
/**
 * updateCurrentAuthUserServerRouteRepository Tests
 *
 * Tests the repository that updates the current user via auth.updateUser.
 * Mocks the Supabase server route client. Verifies:
 * - Calls auth.updateUser with converted attributes and options
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";
import { ValidationError } from "@shared/errors/validation_error";
import { updateCurrentAuthUserServerRouteRepository } from "./update_current_auth_user_server_route_repository";

function makeMockClient({ error = null }: { error?: unknown } = {}) {
  const updateUser = vi.fn().mockResolvedValue({ error });
  return { auth: { updateUser }, updateUser };
}

const writeData = new AuthUserWrite({ email: "new@example.com", password: "newpass" });

describe("updateCurrentAuthUserServerRouteRepository", () => {
  it("calls auth.updateUser with converted attributes", async () => {
    const mock = makeMockClient();
    const result = await updateCurrentAuthUserServerRouteRepository({
      data: writeData,
      client: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.updateUser).toHaveBeenCalledWith(expect.objectContaining({ email: "new@example.com", password: "newpass" }), undefined);
  });

  it("passes options through to auth.updateUser", async () => {
    const mock = makeMockClient();
    await updateCurrentAuthUserServerRouteRepository({
      data: writeData,
      client: mock as never,
      options: { emailRedirectTo: "https://example.com/callback" },
    });
    expect(mock.updateUser).toHaveBeenCalledWith(expect.any(Object), { emailRedirectTo: "https://example.com/callback" });
  });

  it("throws on Supabase error", async () => {
    const mock = makeMockClient({ error: new Error("Auth error") });
    await expect(updateCurrentAuthUserServerRouteRepository({ data: writeData, client: mock as never })).rejects.toThrow("Auth error");
  });

  it("throws ValidationError for null params", async () => {
    await expect(updateCurrentAuthUserServerRouteRepository({ data: null, client: null } as never)).rejects.toThrow(ValidationError);
  });
});
