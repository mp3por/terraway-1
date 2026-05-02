/// <reference types="vitest/globals" />
/**
 * uploadAvatarServerRouteService Tests
 *
 * Tests the service that uploads an avatar, updates the profile, and returns the updated profile.
 * Mocks: replaceAvatarServerRouteProvider, getProfileByIdServerRouteRepository,
 *        updateProfileServerRouteRepository, userIsNotAnonymousOrThrow
 * Verifies:
 * - Checks user is not anonymous
 * - Calls provider to replace avatar → returns URL
 * - Updates profile with new avatarUrl
 * - Returns refreshed profile
 * - Throws when user is anonymous
 * - Throws on provider failure
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { Profile } from "@shared/domain/profile/profile";
import { UserMustNotBeAnonymousError } from "@shared/errors/user_must_not_be_anonymous_error";
import { ValidationError } from "@shared/errors/validation_error";

function makeUser(overrides: Partial<ConstructorParameters<typeof AuthUser>[0]> = {}): AuthUser {
  return new AuthUser({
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
    ...overrides,
  });
}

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

const mockUpdatedProfile = new Profile({
  id: "user-1",
  fullName: "Test User",
  avatarUrl: "https://storage.example.com/avatars/user-1.jpg",
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-02"),
});

const fakeRouteClient = {} as never;

const { mockReplaceAvatar, mockGetProfile, mockUpdateProfile, mockUserIsNotAnonymousOrThrow } = vi.hoisted(() => ({
  mockReplaceAvatar: vi.fn(),
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn(),
  mockUserIsNotAnonymousOrThrow: vi.fn(),
}));

vi.mock("@server/providers/profile/replace_avatar_server_route_provider", () => ({
  replaceAvatarServerRouteProvider: mockReplaceAvatar,
}));

vi.mock("@server/repositories/profile/get_profile_by_id_server_route_repository", () => ({
  getProfileByIdServerRouteRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_route_repository", () => ({
  updateProfileServerRouteRepository: mockUpdateProfile,
}));

vi.mock("@shared/auth/user_is_anonymous", () => ({
  userIsNotAnonymousOrThrow: mockUserIsNotAnonymousOrThrow,
}));

import { uploadAvatarServerRouteService } from "./upload_avatar_server_route_service";

describe("uploadAvatarServerRouteService", () => {
  const mockFile = new File(["image"], "avatar.jpg", { type: "image/jpeg" });

  beforeEach(() => {
    vi.clearAllMocks();
    mockUserIsNotAnonymousOrThrow.mockReturnValue(undefined);
    mockReplaceAvatar.mockResolvedValue("https://storage.example.com/avatars/user-1.jpg");
    // First call: get current profile, second call: get updated profile
    mockGetProfile.mockResolvedValueOnce(mockProfile).mockResolvedValueOnce(mockUpdatedProfile);
    mockUpdateProfile.mockResolvedValue(undefined);
  });

  it("returns the refreshed profile after avatar upload", async () => {
    const result = await uploadAvatarServerRouteService({
      routeClient: fakeRouteClient,
      user: makeUser(),
      file: mockFile,
    });
    expect(result).toBe(mockUpdatedProfile);
  });

  it("checks user is not anonymous", async () => {
    await uploadAvatarServerRouteService({
      routeClient: fakeRouteClient,
      user: makeUser(),
      file: mockFile,
    });
    expect(mockUserIsNotAnonymousOrThrow).toHaveBeenCalledWith({ user: expect.any(AuthUser) });
  });

  it("calls replaceAvatarServerRouteProvider with correct params", async () => {
    await uploadAvatarServerRouteService({
      routeClient: fakeRouteClient,
      user: makeUser(),
      file: mockFile,
    });
    expect(mockReplaceAvatar).toHaveBeenCalledWith({
      routeClient: fakeRouteClient,
      userId: "user-1",
      file: mockFile,
    });
  });

  it("updates profile with new avatar URL", async () => {
    await uploadAvatarServerRouteService({
      routeClient: fakeRouteClient,
      user: makeUser(),
      file: mockFile,
    });
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    const callArgs = mockUpdateProfile.mock.calls[0]?.[0] as { data: { avatarUrl: string } };
    expect(callArgs.data.avatarUrl).toBe("https://storage.example.com/avatars/user-1.jpg");
  });

  it("throws UserMustNotBeAnonymousError when user is anonymous", async () => {
    mockUserIsNotAnonymousOrThrow.mockImplementation(() => {
      throw new UserMustNotBeAnonymousError();
    });
    await expect(
      uploadAvatarServerRouteService({
        routeClient: fakeRouteClient,
        user: makeUser({ isAnonymous: true }),
        file: mockFile,
      })
    ).rejects.toThrow(UserMustNotBeAnonymousError);
  });

  it("throws when avatar provider fails", async () => {
    mockReplaceAvatar.mockRejectedValueOnce(new Error("Storage error"));
    await expect(
      uploadAvatarServerRouteService({
        routeClient: fakeRouteClient,
        user: makeUser(),
        file: mockFile,
      })
    ).rejects.toThrow("Storage error");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(uploadAvatarServerRouteService({ routeClient: null, user: null, file: null } as never)).rejects.toThrow(ValidationError);
  });
});
