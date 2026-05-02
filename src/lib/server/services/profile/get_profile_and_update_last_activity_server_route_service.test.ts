/// <reference types="vitest/globals" />
/**
 * getProfileAndUpdateLastActivityServerRouteService Tests
 *
 * Tests the service that fetches a profile and updates its lastActivityAt timestamp.
 * Mocks: getProfileByIdServerRouteRepository, updateProfileServerRouteRepository
 * Verifies:
 * - Gets profile by user id
 * - Updates profile with new lastActivityAt and updatedAt
 * - Returns the original profile (not the updated one)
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
  fullName: "Test User",
  avatarUrl: null,
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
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

import { getProfileAndUpdateLastActivityServerRouteService } from "./get_profile_and_update_last_activity_server_route_service";

describe("getProfileAndUpdateLastActivityServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProfile.mockResolvedValue(mockProfile);
    mockUpdateProfile.mockResolvedValue(undefined);
  });

  it("returns the profile", async () => {
    const result = await getProfileAndUpdateLastActivityServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
    });
    expect(result).toBe(mockProfile);
  });

  it("gets profile by user id", async () => {
    await getProfileAndUpdateLastActivityServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
    });
    expect(mockGetProfile).toHaveBeenCalledWith({
      userId: "user-1",
      client: fakeRouteClient,
    });
  });

  it("updates profile with lastActivityAt and updatedAt", async () => {
    await getProfileAndUpdateLastActivityServerRouteService({
      routeClient: fakeRouteClient,
      user: mockUser,
    });
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    const callArgs = mockUpdateProfile.mock.calls[0]?.[0] as { data: { lastActivityAt: Date; updatedAt: Date } };
    expect(callArgs.data.lastActivityAt).toBeInstanceOf(Date);
    expect(callArgs.data.updatedAt).toBeInstanceOf(Date);
  });

  it("throws when getProfile fails", async () => {
    mockGetProfile.mockRejectedValueOnce(new Error("DB error"));
    await expect(
      getProfileAndUpdateLastActivityServerRouteService({
        routeClient: fakeRouteClient,
        user: mockUser,
      })
    ).rejects.toThrow("DB error");
  });

  it("throws when updateProfile fails", async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error("Update error"));
    await expect(
      getProfileAndUpdateLastActivityServerRouteService({
        routeClient: fakeRouteClient,
        user: mockUser,
      })
    ).rejects.toThrow("Update error");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(getProfileAndUpdateLastActivityServerRouteService({ routeClient: null, user: null } as never)).rejects.toThrow(ValidationError);
  });
});
