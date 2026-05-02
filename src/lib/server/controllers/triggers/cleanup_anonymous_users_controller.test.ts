/// <reference types="vitest/globals" />
/**
 * cleanupAnonymousUsersController Tests
 *
 * Tests the controller that triggers cleanup of inactive anonymous users.
 * Mocks: cleanupAnonymousUsersAdminService
 * Verifies:
 * - Calls service with adminClient
 * - Returns { deleted: number }
 * - Propagates service errors
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";

const { mockService } = vi.hoisted(() => ({
  mockService: vi.fn(),
}));

vi.mock("@server/services/triggers/cleanup_anonymous_users_admin_service", () => ({
  cleanupAnonymousUsersAdminService: mockService,
}));

import { cleanupAnonymousUsersController } from "./cleanup_anonymous_users_controller";

const fakeAdminClient = {} as never;

describe("cleanupAnonymousUsersController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockService.mockResolvedValue({ deleted: 5 });
  });

  it("returns { deleted } from service", async () => {
    const result = await cleanupAnonymousUsersController({ adminClient: fakeAdminClient });
    expect(result).toEqual({ deleted: 5 });
  });

  it("calls service with adminClient", async () => {
    await cleanupAnonymousUsersController({ adminClient: fakeAdminClient });
    expect(mockService).toHaveBeenCalledWith({ adminClient: fakeAdminClient });
  });

  it("propagates service errors", async () => {
    mockService.mockRejectedValueOnce(new Error("Service failed"));
    await expect(cleanupAnonymousUsersController({ adminClient: fakeAdminClient })).rejects.toThrow("Service failed");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(cleanupAnonymousUsersController({ adminClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
