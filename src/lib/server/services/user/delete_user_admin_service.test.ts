/// <reference types="vitest/globals" />
/**
 * deleteUserAdminService Tests
 *
 * Tests the service that deletes a user and their scoped data.
 * Mocks: deleteUserScopedDataAdminProvider, deleteUserByIdAdminRepository
 * Verifies:
 * - Deletes user-scoped storage data before deleting the user
 * - Calls deleteUserByIdAdminRepository
 * - Order: storage first, then user deletion
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";

const { mockDeleteScopedData, mockDeleteUser } = vi.hoisted(() => ({
  mockDeleteScopedData: vi.fn().mockResolvedValue(undefined),
  mockDeleteUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@server/providers/user/delete_user_scoped_data_admin_provider", () => ({
  deleteUserScopedDataAdminProvider: mockDeleteScopedData,
}));

vi.mock("@server/repositories/user/delete_user_by_id_admin_repository", () => ({
  deleteUserByIdAdminRepository: mockDeleteUser,
}));

import { deleteUserAdminService } from "./delete_user_admin_service";

const fakeAdminClient = {} as never;

describe("deleteUserAdminService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes user-scoped data", async () => {
    await deleteUserAdminService({ adminClient: fakeAdminClient, userId: "user-1" });
    expect(mockDeleteScopedData).toHaveBeenCalledWith({
      adminClient: fakeAdminClient,
      userId: "user-1",
    });
  });

  it("deletes the user via repository", async () => {
    await deleteUserAdminService({ adminClient: fakeAdminClient, userId: "user-1" });
    expect(mockDeleteUser).toHaveBeenCalledWith({
      userId: "user-1",
      adminClient: fakeAdminClient,
    });
  });

  it("deletes storage data before deleting user (order matters)", async () => {
    const callOrder: string[] = [];
    mockDeleteScopedData.mockImplementation(async () => {
      callOrder.push("storage");
    });
    mockDeleteUser.mockImplementation(async () => {
      callOrder.push("user");
    });

    await deleteUserAdminService({ adminClient: fakeAdminClient, userId: "user-1" });
    expect(callOrder).toEqual(["storage", "user"]);
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(deleteUserAdminService({ adminClient: null, userId: "" } as never)).rejects.toThrow(ValidationError);
  });

  it("propagates errors from deleteUserScopedDataAdminProvider", async () => {
    mockDeleteScopedData.mockRejectedValueOnce(new Error("Storage error"));
    await expect(deleteUserAdminService({ adminClient: fakeAdminClient, userId: "user-1" })).rejects.toThrow("Storage error");
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });

  it("propagates errors from deleteUserByIdAdminRepository", async () => {
    mockDeleteUser.mockRejectedValueOnce(new Error("Delete error"));
    await expect(deleteUserAdminService({ adminClient: fakeAdminClient, userId: "user-1" })).rejects.toThrow("Delete error");
  });
});
