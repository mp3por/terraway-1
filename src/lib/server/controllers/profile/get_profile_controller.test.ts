/// <reference types="vitest/globals" />
/**
 * getProfileController Tests
 *
 * Tests the controller that gets a user's profile.
 * Mocks: getCurrentAuthUserServerRouteRepository, getProfileAndUpdateLastActivityServerRouteService
 * Verifies:
 * - Gets current user from routeClient
 * - Calls service with routeClient and user
 * - Returns { profile }
 * - Throws when auth fails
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

const { mockGetUser, mockService } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockService: vi.fn(),
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_route_repository", () => ({
  getCurrentAuthUserServerRouteRepository: mockGetUser,
}));

vi.mock("@server/services/profile/get_profile_and_update_last_activity_server_route_service", () => ({
  getProfileAndUpdateLastActivityServerRouteService: mockService,
}));

import { getProfileController } from "./get_profile_controller";

describe("getProfileController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue(mockProfile);
  });

  it("returns { profile } from service", async () => {
    const result = await getProfileController({ routeClient: fakeRouteClient });
    expect(result).toEqual({ profile: mockProfile });
  });

  it("gets the current user from route client", async () => {
    await getProfileController({ routeClient: fakeRouteClient });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("calls service with routeClient and user", async () => {
    await getProfileController({ routeClient: fakeRouteClient });
    expect(mockService).toHaveBeenCalledWith({
      routeClient: fakeRouteClient,
      user: mockUser,
    });
  });

  it("throws when auth fails", async () => {
    mockGetUser.mockRejectedValueOnce(new Error("Unauthorized"));
    await expect(getProfileController({ routeClient: fakeRouteClient })).rejects.toThrow("Unauthorized");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(getProfileController({ routeClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
