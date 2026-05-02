/// <reference types="vitest/globals" />
/**
 * registerServerRouteService Tests
 *
 * Tests the service that registers an anonymous user (upgrades to email user).
 * Mocks: getProfileByIdServerRouteRepository, updateProfileServerRouteRepository,
 *        getCurrentAuthUserServerRouteRepository, updateCurrentAuthUserServerRouteRepository,
 *        userIsAnonymousOrThrow
 * Verifies:
 * - Validates user is anonymous
 * - Updates profile optimistically with email, fullName, needsPassword=true
 * - Calls updateCurrentAuthUserServerRouteRepository with email + full_name + emailRedirectTo
 * - Rolls back profile on auth update failure
 * - Returns the updated user
 * - Throws ValidationError on invalid params
 * - Throws UserMustBeAnonymousError when user is not anonymous
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { Profile } from "@shared/domain/profile/profile";
import { UserMustBeAnonymousError } from "@shared/errors/user_must_be_anonymous_error";
import { ValidationError } from "@shared/errors/validation_error";

const mockProfile = new Profile({
  id: "anon-user-1",
  fullName: null,
  avatarUrl: null,
  email: null,
  needsPassword: null,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
});

const { mockGetProfile, mockUpdateProfile, mockGetCurrentUser, mockUpdateAuthUser } = vi.hoisted(() => ({
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn().mockResolvedValue(undefined),
  mockGetCurrentUser: vi.fn(),
  mockUpdateAuthUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@server/repositories/profile/get_profile_by_id_server_route_repository", () => ({
  getProfileByIdServerRouteRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_route_repository", () => ({
  updateProfileServerRouteRepository: mockUpdateProfile,
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_route_repository", () => ({
  getCurrentAuthUserServerRouteRepository: mockGetCurrentUser,
}));

vi.mock("@server/repositories/user/update_current_auth_user_server_route_repository", () => ({
  updateCurrentAuthUserServerRouteRepository: mockUpdateAuthUser,
}));

import { registerServerRouteService } from "./register_server_route_service";

function makeAnonUser(): AuthUser {
  return new AuthUser({
    id: "anon-user-1",
    aud: "authenticated",
    userMetadata: {},
    createdAt: new Date("2024-01-01"),
    email: null,
    phone: null,
    role: null,
    updatedAt: null,
    confirmedAt: null,
    emailConfirmedAt: null,
    phoneConfirmedAt: null,
    lastSignInAt: null,
    isAnonymous: true,
    isSsoUser: null,
    identities: [],
    newEmail: null,
  });
}

function makeNonAnonUser(): AuthUser {
  return new AuthUser({
    id: "real-user-1",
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
}

function makeRegisteredUser(): AuthUser {
  return new AuthUser({
    id: "anon-user-1",
    aud: "authenticated",
    userMetadata: { full_name: "New User" },
    createdAt: new Date("2024-01-01"),
    email: "new@test.com",
    phone: null,
    role: null,
    updatedAt: new Date("2024-01-02"),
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

describe("registerServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProfile.mockResolvedValue(mockProfile);
    mockGetCurrentUser.mockResolvedValue(makeRegisteredUser());
  });

  it("returns the updated user after registration", async () => {
    const result = await registerServerRouteService({
      email: "new@test.com",
      fullName: "New User",
      user: makeAnonUser(),
      routeClient: fakeRouteClient,
      emailRedirectTo: "https://app.com/callback",
    });
    expect(result.user).toBeInstanceOf(AuthUser);
    expect(result.user.id).toBe("anon-user-1");
  });

  it("updates profile optimistically with email, fullName, needsPassword=true", async () => {
    await registerServerRouteService({
      email: "new@test.com",
      fullName: "New User",
      user: makeAnonUser(),
      routeClient: fakeRouteClient,
      emailRedirectTo: "https://app.com/callback",
    });
    const firstUpdateCall = mockUpdateProfile.mock.calls[0]?.[0] as {
      data: { email: string; fullName: string; needsPassword: boolean };
    };
    expect(firstUpdateCall.data.email).toBe("new@test.com");
    expect(firstUpdateCall.data.fullName).toBe("New User");
    expect(firstUpdateCall.data.needsPassword).toBe(true);
  });

  it("calls updateCurrentAuthUserServerRouteRepository with email, full_name, and emailRedirectTo", async () => {
    await registerServerRouteService({
      email: "new@test.com",
      fullName: "New User",
      user: makeAnonUser(),
      routeClient: fakeRouteClient,
      emailRedirectTo: "https://app.com/callback",
    });
    expect(mockUpdateAuthUser).toHaveBeenCalledTimes(1);
    const callArgs = mockUpdateAuthUser.mock.calls[0]?.[0] as {
      data: { email: string; data: { full_name: string } };
      client: unknown;
      options: { emailRedirectTo: string };
    };
    expect(callArgs.data.email).toBe("new@test.com");
    expect(callArgs.data.data).toEqual({ full_name: "New User" });
    expect(callArgs.client).toBe(fakeRouteClient);
    expect(callArgs.options).toEqual({ emailRedirectTo: "https://app.com/callback" });
  });

  it("rolls back profile on auth update failure", async () => {
    const authError = new Error("Auth update failed");
    mockUpdateAuthUser.mockRejectedValueOnce(authError);

    await expect(
      registerServerRouteService({
        email: "new@test.com",
        fullName: "New User",
        user: makeAnonUser(),
        routeClient: fakeRouteClient,
        emailRedirectTo: "https://app.com/callback",
      })
    ).rejects.toThrow("Auth update failed");

    // Should have called updateProfile twice: optimistic + rollback
    expect(mockUpdateProfile).toHaveBeenCalledTimes(2);
    // Rollback should restore original profile data
    const rollbackCall = mockUpdateProfile.mock.calls[1]?.[0] as {
      data: { email: string | null; fullName: string | null; needsPassword: boolean | null };
    };
    expect(rollbackCall.data.email).toBe(null);
    expect(rollbackCall.data.fullName).toBe(null);
    expect(rollbackCall.data.needsPassword).toBe(null);
  });

  it("throws UserMustBeAnonymousError when user is not anonymous", async () => {
    await expect(
      registerServerRouteService({
        email: "new@test.com",
        fullName: "New User",
        user: makeNonAnonUser(),
        routeClient: fakeRouteClient,
        emailRedirectTo: "https://app.com/callback",
      })
    ).rejects.toThrow(UserMustBeAnonymousError);
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(registerServerRouteService({ email: "", fullName: "", user: null, routeClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
