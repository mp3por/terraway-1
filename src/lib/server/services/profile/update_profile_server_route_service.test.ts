/// <reference types="vitest/globals" />
/**
 * updateProfileServerRouteService Tests
 *
 * Tests the service that updates a user's profile fullName.
 * Mocks: getProfileByIdServerRouteRepository, updateProfileServerRouteRepository
 * Verifies:
 * - Returns existing profile when fullName is unchanged (no-op)
 * - Updates profile and returns refreshed profile when fullName changes
 * - Throws on get failure
 * - Throws on update failure
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { Profile } from "@shared/domain/profile/profile";
import { ValidationError } from "@shared/errors/validation_error";

const mockUser = new AuthUser({
  id: "user-1",
  aud: "authenticated",
  userMetadata: {},
  createdAt: new Date("2024-01-01"),
  email: "user@test.com",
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

const mockProfile = new Profile({
  id: "user-1",
  fullName: "Original Name",
  avatarUrl: null,
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
});

const mockUpdatedProfile = new Profile({
  id: "user-1",
  fullName: "New Name",
  avatarUrl: null,
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-02"),
});

const fakeRouteClient = {} as never;

const { mockGetProfile, mockUpdateProfile } = vi.hoisted(() => ({
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn(),
}));

vi.mock("@server/repositories/profile/get_profile_by_id_server_route_repository", () => ({
  getProfileByIdServerRouteRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_route_repository", () => ({
  updateProfileServerRouteRepository: mockUpdateProfile,
}));

import { updateProfileServerRouteService } from "./update_profile_server_route_service";

describe("updateProfileServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateProfile.mockResolvedValue(undefined);
  });

  it("returns existing profile without update when fullName is unchanged", async () => {
    mockGetProfile.mockResolvedValue(mockProfile);
    const result = await updateProfileServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
      fullName: "Original Name",
    });
    expect(result).toBe(mockProfile);
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("updates and returns refreshed profile when fullName changes", async () => {
    // First call: get original, second call: get updated
    mockGetProfile.mockResolvedValueOnce(mockProfile).mockResolvedValueOnce(mockUpdatedProfile);
    const result = await updateProfileServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
      fullName: "New Name",
    });
    expect(result).toBe(mockUpdatedProfile);
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    const callArgs = mockUpdateProfile.mock.calls[0]?.[0] as { data: { fullName: string } };
    expect(callArgs.data.fullName).toBe("New Name");
  });

  it("fetches profile twice when fullName changes (before + after update)", async () => {
    mockGetProfile.mockResolvedValueOnce(mockProfile).mockResolvedValueOnce(mockUpdatedProfile);
    await updateProfileServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
      fullName: "New Name",
    });
    expect(mockGetProfile).toHaveBeenCalledTimes(2);
  });

  it("throws when getProfile fails", async () => {
    mockGetProfile.mockRejectedValueOnce(new Error("DB error"));
    await expect(
      updateProfileServerRouteService({
        routeClient: fakeRouteClient,
        user: mockUser,
        fullName: "New Name",
      })
    ).rejects.toThrow("DB error");
  });

  it("throws when updateProfile fails", async () => {
    mockGetProfile.mockResolvedValue(mockProfile);
    mockUpdateProfile.mockRejectedValueOnce(new Error("Update error"));
    await expect(
      updateProfileServerRouteService({
        routeClient: fakeRouteClient,
        user: mockUser,
        fullName: "New Name",
      })
    ).rejects.toThrow("Update error");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(updateProfileServerRouteService({ routeClient: null, user: null, fullName: "" } as never)).rejects.toThrow(ValidationError);
  });
});
