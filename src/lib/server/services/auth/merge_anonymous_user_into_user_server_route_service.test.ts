/// <reference types="vitest/globals" />
/**
 * mergeAnonymousUserIntoUserServerRouteService Tests
 *
 * Tests the service that merges an anonymous user's data into a real user.
 * Mocks: getMergeTokenByTokenAdminRepository, deleteMergeTokenByIdAdminRepository,
 *        getProfileByIdServerRouteRepository, updateProfileServerRouteRepository,
 *        deleteUserAdminService
 * Verifies:
 * - Validates user is not anonymous
 * - Validates merge token is not expired
 * - Merges profile fields (fullName, avatarUrl) from anon to target when target is empty
 * - Does not overwrite existing target profile fields
 * - Deletes the merge token after merge
 * - Deletes the anonymous user after merge
 * - Returns { merged: true } when profile was updated
 * - Returns { merged: false } when no profile changes needed
 * - Throws on expired token
 * - Throws on self-merge attempt
 * - Throws ValidationError on invalid params
 * - Throws UserMustNotBeAnonymousError when user is anonymous
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { MergeToken } from "@shared/domain/merge_token/merge_token";
import { Profile } from "@shared/domain/profile/profile";
import { MergeAnonymousUserIntoUserError } from "@shared/errors/merge_anonymous_user_into_user_error";
import { UserMustNotBeAnonymousError } from "@shared/errors/user_must_not_be_anonymous_error";
import { ValidationError } from "@shared/errors/validation_error";

const { mockGetToken, mockDeleteToken, mockGetProfile, mockUpdateProfile, mockDeleteUser } = vi.hoisted(() => ({
  mockGetToken: vi.fn(),
  mockDeleteToken: vi.fn().mockResolvedValue(undefined),
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn().mockResolvedValue(undefined),
  mockDeleteUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@server/repositories/merge_token/get_merge_token_by_token_admin_repository", () => ({
  getMergeTokenByTokenAdminRepository: mockGetToken,
}));

vi.mock("@server/repositories/merge_token/delete_merge_token_by_id_admin_repository", () => ({
  deleteMergeTokenByIdAdminRepository: mockDeleteToken,
}));

vi.mock("@server/repositories/profile/get_profile_by_id_server_route_repository", () => ({
  getProfileByIdServerRouteRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_route_repository", () => ({
  updateProfileServerRouteRepository: mockUpdateProfile,
}));

vi.mock("@server/services/user/delete_user_admin_service", () => ({
  deleteUserAdminService: mockDeleteUser,
}));

import { mergeAnonymousUserIntoUserServerRouteService } from "./merge_anonymous_user_into_user_server_route_service";

function makeRealUser(id = "real-user-1"): AuthUser {
  return new AuthUser({
    id,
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

function makeMergeToken(overrides: Partial<{ expiresAt: Date; anonymousUserId: string }> = {}): MergeToken {
  return new MergeToken({
    id: "token-id-1",
    token: "valid-token",
    anonymousUserId: overrides.anonymousUserId ?? "anon-user-1",
    createdAt: new Date("2024-01-01"),
    expiresAt: overrides.expiresAt ?? new Date(Date.now() + 600000), // 10 min from now
  });
}

function makeProfile(id: string, overrides: Partial<{ fullName: string | null; avatarUrl: string | null }> = {}): Profile {
  return new Profile({
    id,
    fullName: overrides.fullName ?? null,
    avatarUrl: overrides.avatarUrl ?? null,
    email: null,
    needsPassword: null,
    lastActivityAt: null,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  });
}

const fakeAdminClient = {} as never;
const fakeRouteClient = {} as never;

describe("mergeAnonymousUserIntoUserServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns { merged: true } when anon profile has data target lacks", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile
      .mockResolvedValueOnce(makeProfile("anon-user-1", { fullName: "Anon Name", avatarUrl: "http://avatar.png" }))
      .mockResolvedValueOnce(makeProfile("real-user-1"));

    const result = await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(result).toEqual({ merged: true });
  });

  it("merges fullName and avatarUrl from anon to target when target is empty", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile
      .mockResolvedValueOnce(makeProfile("anon-user-1", { fullName: "Anon Name", avatarUrl: "http://avatar.png" }))
      .mockResolvedValueOnce(makeProfile("real-user-1"));

    await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    const updateCall = mockUpdateProfile.mock.calls[0]?.[0] as {
      userId: string;
      data: { fullName: string; avatarUrl: string };
    };
    expect(updateCall.userId).toBe("real-user-1");
    expect(updateCall.data.fullName).toBe("Anon Name");
    expect(updateCall.data.avatarUrl).toBe("http://avatar.png");
  });

  it("does not overwrite existing target profile fields", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile
      .mockResolvedValueOnce(makeProfile("anon-user-1", { fullName: "Anon Name", avatarUrl: "http://anon-avatar.png" }))
      .mockResolvedValueOnce(makeProfile("real-user-1", { fullName: "Real Name", avatarUrl: "http://real-avatar.png" }));

    const result = await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(result).toEqual({ merged: false });
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("returns { merged: false } when no profile changes needed", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    // Anon profile has nothing to offer
    mockGetProfile.mockResolvedValueOnce(makeProfile("anon-user-1")).mockResolvedValueOnce(makeProfile("real-user-1"));

    const result = await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(result).toEqual({ merged: false });
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("deletes the merge token after merge", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile.mockResolvedValue(makeProfile("user"));

    await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(mockDeleteToken).toHaveBeenCalledWith({
      id: "token-id-1",
      adminClient: fakeAdminClient,
    });
  });

  it("deletes the anonymous user after merge", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile.mockResolvedValue(makeProfile("user"));

    await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(mockDeleteUser).toHaveBeenCalledWith({
      adminClient: fakeAdminClient,
      userId: "anon-user-1",
    });
  });

  it("throws MergeAnonymousUserIntoUserError on expired token", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken({ expiresAt: new Date("2020-01-01") }));

    await expect(
      mergeAnonymousUserIntoUserServerRouteService({
        token: "valid-token",
        user: makeRealUser(),
        adminClient: fakeAdminClient,
        routeClient: fakeRouteClient,
      })
    ).rejects.toThrow(MergeAnonymousUserIntoUserError);

    // Should delete the expired token
    expect(mockDeleteToken).toHaveBeenCalledWith({
      id: "token-id-1",
      adminClient: fakeAdminClient,
    });
  });

  it("throws MergeAnonymousUserIntoUserError on self-merge attempt", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken({ anonymousUserId: "real-user-1" }));

    await expect(
      mergeAnonymousUserIntoUserServerRouteService({
        token: "valid-token",
        user: makeRealUser("real-user-1"),
        adminClient: fakeAdminClient,
        routeClient: fakeRouteClient,
      })
    ).rejects.toThrow(MergeAnonymousUserIntoUserError);
  });

  it("throws UserMustNotBeAnonymousError when user is anonymous", async () => {
    await expect(
      mergeAnonymousUserIntoUserServerRouteService({
        token: "valid-token",
        user: makeAnonUser(),
        adminClient: fakeAdminClient,
        routeClient: fakeRouteClient,
      })
    ).rejects.toThrow(UserMustNotBeAnonymousError);
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(
      mergeAnonymousUserIntoUserServerRouteService({ token: "", user: null, adminClient: null, routeClient: null } as never)
    ).rejects.toThrow(ValidationError);
  });

  it("only merges fullName when target lacks it but anon has it", async () => {
    mockGetToken.mockResolvedValue(makeMergeToken());
    mockGetProfile
      .mockResolvedValueOnce(makeProfile("anon-user-1", { fullName: "Anon Name" }))
      .mockResolvedValueOnce(makeProfile("real-user-1", { avatarUrl: "http://existing.png" }));

    const result = await mergeAnonymousUserIntoUserServerRouteService({
      token: "valid-token",
      user: makeRealUser(),
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });

    expect(result).toEqual({ merged: true });
    const updateCall = mockUpdateProfile.mock.calls[0]?.[0] as {
      data: { fullName: string; avatarUrl: string };
    };
    expect(updateCall.data.fullName).toBe("Anon Name");
    expect(updateCall.data.avatarUrl).toBe("http://existing.png");
  });
});
