/// <reference types="vitest/globals" />
/**
 * setPasswordServerRouteService Tests
 *
 * Tests the service that sets a password for a user (OAuth users setting password).
 * Mocks: getProfileByIdServerRouteRepository, updateProfileServerRouteRepository,
 *        updateCurrentAuthUserServerRouteRepository
 * Verifies:
 * - Sets needsPassword=false optimistically on profile
 * - Calls updateCurrentAuthUserServerRouteRepository with password
 * - Rolls back profile on auth update failure
 * - Returns the final profile
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { Profile } from "@shared/domain/profile/profile";
import { ValidationError } from "@shared/errors/validation_error";

const mockProfile = new Profile({
  id: "user-1",
  fullName: "Test User",
  avatarUrl: null,
  email: "test@test.com",
  needsPassword: true,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
});

const mockUpdatedProfile = new Profile({
  id: "user-1",
  fullName: "Test User",
  avatarUrl: null,
  email: "test@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-02"),
});

const { mockGetProfile, mockUpdateProfile, mockUpdateAuthUser } = vi.hoisted(() => ({
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn().mockResolvedValue(undefined),
  mockUpdateAuthUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@server/repositories/profile/get_profile_by_id_server_route_repository", () => ({
  getProfileByIdServerRouteRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_route_repository", () => ({
  updateProfileServerRouteRepository: mockUpdateProfile,
}));

vi.mock("@server/repositories/user/update_current_auth_user_server_route_repository", () => ({
  updateCurrentAuthUserServerRouteRepository: mockUpdateAuthUser,
}));

import { setPasswordServerRouteService } from "./set_password_server_route_service";

function makeUser(): AuthUser {
  return new AuthUser({
    id: "user-1",
    aud: "authenticated",
    userMetadata: {},
    createdAt: new Date("2024-01-01"),
    email: "test@test.com",
    phone: null,
    role: null,
    updatedAt: null,
    confirmedAt: null,
    emailConfirmedAt: null,
    phoneConfirmedAt: null,
    lastSignInAt: null,
    isAnonymous: false,
    isSsoUser: null,
    identities: [{ provider: "email" }],
    newEmail: null,
  });
}

const fakeRouteClient = {} as never;

describe("setPasswordServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // First call returns initial profile, last call returns updated profile
    mockGetProfile.mockResolvedValueOnce(mockProfile).mockResolvedValueOnce(mockUpdatedProfile);
  });

  it("returns the final profile after setting password", async () => {
    const result = await setPasswordServerRouteService({
      password: "newpassword123",
      user: makeUser(),
      routeClient: fakeRouteClient,
    });
    expect(result).toEqual({ profile: mockUpdatedProfile });
  });

  it("sets needsPassword=false optimistically on profile", async () => {
    await setPasswordServerRouteService({
      password: "newpassword123",
      user: makeUser(),
      routeClient: fakeRouteClient,
    });
    // First updateProfile call should set needsPassword to false
    const firstUpdateCall = mockUpdateProfile.mock.calls[0]?.[0] as { data: { needsPassword: boolean } };
    expect(firstUpdateCall.data.needsPassword).toBe(false);
  });

  it("calls updateCurrentAuthUserServerRouteRepository with password", async () => {
    await setPasswordServerRouteService({
      password: "newpassword123",
      user: makeUser(),
      routeClient: fakeRouteClient,
    });
    expect(mockUpdateAuthUser).toHaveBeenCalledTimes(1);
    const callArgs = mockUpdateAuthUser.mock.calls[0]?.[0] as { data: { password: string }; client: unknown };
    expect(callArgs.data.password).toBe("newpassword123");
    expect(callArgs.client).toBe(fakeRouteClient);
  });

  it("rolls back profile on auth update failure", async () => {
    const authError = new Error("Auth update failed");
    mockUpdateAuthUser.mockRejectedValueOnce(authError);

    await expect(
      setPasswordServerRouteService({
        password: "newpassword123",
        user: makeUser(),
        routeClient: fakeRouteClient,
      })
    ).rejects.toThrow("Auth update failed");

    // Should have called updateProfile twice: optimistic + rollback
    expect(mockUpdateProfile).toHaveBeenCalledTimes(2);
    // Rollback call should restore original needsPassword value
    const rollbackCall = mockUpdateProfile.mock.calls[1]?.[0] as { data: { needsPassword: boolean | null } };
    expect(rollbackCall.data.needsPassword).toBe(true);
  });

  it("fetches profile twice on success (before + after)", async () => {
    await setPasswordServerRouteService({
      password: "newpassword123",
      user: makeUser(),
      routeClient: fakeRouteClient,
    });
    expect(mockGetProfile).toHaveBeenCalledTimes(2);
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(setPasswordServerRouteService({ password: "", user: null, routeClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
