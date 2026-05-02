/// <reference types="vitest/globals" />
/**
 * updateProfileServerRouteRepository Tests
 *
 * Tests the repository that updates a profile in the database.
 * Mocks the Supabase server route client chain. Verifies:
 * - Calls update→eq with the correct userId and converted data
 * - Returns void on success
 * - Throws on Supabase error
 * - Throws ValidationError on invalid params
 */
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { ValidationError } from "@shared/errors/validation_error";
import { updateProfileServerRouteRepository } from "./update_profile_server_route_repository";

const now = new Date("2024-06-01T12:00:00Z");

const validWrite = new ProfileWrite({
  id: "user-1",
  fullName: "Updated Name",
  avatarUrl: null,
  email: "updated@example.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: now,
  updatedAt: now,
});

function makeMockClient({ error = null }: { error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ error });
  const update = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ update });
  return { from, update, eq };
}

describe("updateProfileServerRouteRepository", () => {
  it("calls update→eq with the correct data and returns void", async () => {
    const mock = makeMockClient();
    const result = await updateProfileServerRouteRepository({
      userId: "user-1",
      data: validWrite,
      client: mock as never,
    });
    expect(result).toBeUndefined();
    expect(mock.from).toHaveBeenCalledWith("profiles");
    expect(mock.update).toHaveBeenCalledWith(
      expect.objectContaining({
        full_name: "Updated Name",
        avatar_url: null,
        email: "updated@example.com",
      })
    );
    expect(mock.eq).toHaveBeenCalledWith("id", "user-1");
  });

  it("throws when Supabase returns an error", async () => {
    const mock = makeMockClient({ error: new Error("DB error") });
    await expect(updateProfileServerRouteRepository({ userId: "user-1", data: validWrite, client: mock as never })).rejects.toThrow("DB error");
  });

  it("throws ValidationError for empty userId", async () => {
    const mock = makeMockClient();
    await expect(updateProfileServerRouteRepository({ userId: "", data: validWrite, client: mock as never })).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError for null params", async () => {
    await expect(updateProfileServerRouteRepository({ userId: null, data: null, client: null } as never)).rejects.toThrow(ValidationError);
  });
});
