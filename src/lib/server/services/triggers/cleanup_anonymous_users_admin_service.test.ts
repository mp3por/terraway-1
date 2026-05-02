/// <reference types="vitest/globals" />
/**
 * cleanupAnonymousUsersAdminService Tests
 *
 * Tests the service that deletes inactive anonymous users (30+ days).
 * Mocks: findInactiveAnonymousUserIdsAdminRepository, deleteUserAdminService
 * Verifies:
 * - Finds inactive anonymous user IDs
 * - Deletes each user (best-effort via Promise.allSettled)
 * - Returns { deleted: N } with count of successfully deleted users
 * - Returns { deleted: 0 } when no inactive users found
 * - Counts only successful deletions (ignores failures)
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";

const { mockFindInactive, mockDeleteUser } = vi.hoisted(() => ({
  mockFindInactive: vi.fn().mockResolvedValue([]),
  mockDeleteUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@server/repositories/user/find_inactive_anonymous_user_ids_admin_repository", () => ({
  findInactiveAnonymousUserIdsAdminRepository: mockFindInactive,
}));

vi.mock("@server/services/user/delete_user_admin_service", () => ({
  deleteUserAdminService: mockDeleteUser,
}));

import { cleanupAnonymousUsersAdminService } from "./cleanup_anonymous_users_admin_service";

const fakeAdminClient = {} as never;

describe("cleanupAnonymousUsersAdminService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns { deleted: 0 } when no inactive users found", async () => {
    mockFindInactive.mockResolvedValue([]);
    const result = await cleanupAnonymousUsersAdminService({ adminClient: fakeAdminClient });
    expect(result).toEqual({ deleted: 0 });
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });

  it("deletes each inactive user", async () => {
    mockFindInactive.mockResolvedValue(["user-1", "user-2", "user-3"]);
    const result = await cleanupAnonymousUsersAdminService({ adminClient: fakeAdminClient });
    expect(result).toEqual({ deleted: 3 });
    expect(mockDeleteUser).toHaveBeenCalledTimes(3);
    expect(mockDeleteUser).toHaveBeenCalledWith({ adminClient: fakeAdminClient, userId: "user-1" });
    expect(mockDeleteUser).toHaveBeenCalledWith({ adminClient: fakeAdminClient, userId: "user-2" });
    expect(mockDeleteUser).toHaveBeenCalledWith({ adminClient: fakeAdminClient, userId: "user-3" });
  });

  it("counts only successful deletions (ignores failures)", async () => {
    mockFindInactive.mockResolvedValue(["user-1", "user-2", "user-3"]);
    mockDeleteUser.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("Delete failed")).mockResolvedValueOnce(undefined);

    const result = await cleanupAnonymousUsersAdminService({ adminClient: fakeAdminClient });
    expect(result).toEqual({ deleted: 2 });
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(cleanupAnonymousUsersAdminService({ adminClient: null } as never)).rejects.toThrow(ValidationError);
  });

  it("calls findInactiveAnonymousUserIdsAdminRepository with adminClient", async () => {
    await cleanupAnonymousUsersAdminService({ adminClient: fakeAdminClient });
    expect(mockFindInactive).toHaveBeenCalledWith({ adminClient: fakeAdminClient });
  });
});
