/// <reference types="vitest/globals" />
/**
 * uploadAvatarController Tests
 *
 * Tests the controller that uploads a user's avatar via FormData.
 * Mocks: getCurrentAuthUserServerRouteRepository, uploadAvatarServerRouteService
 * Verifies:
 * - Parses FormData from request
 * - Validates avatar with avatarBodySchema
 * - Gets current user
 * - Calls service with file, user, routeClient
 * - Returns { profile: ProfileApi }
 * - Throws ValidationError when formData parsing fails
 * - Throws ValidationError when avatar validation fails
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
  avatarUrl: "https://storage.example.com/avatars/user-1.jpg",
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-02"),
});

const fakeRouteClient = {} as never;

const { mockGetUser, mockService } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockService: vi.fn(),
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_route_repository", () => ({
  getCurrentAuthUserServerRouteRepository: mockGetUser,
}));

vi.mock("@server/services/profile/upload_avatar_server_route_service", () => ({
  uploadAvatarServerRouteService: mockService,
}));

import { uploadAvatarController } from "./upload_avatar_controller";

function makeFormDataRequest(file: File): { formData: () => Promise<FormData> } {
  const formData = new FormData();
  formData.append("avatar", file);
  return { formData: vi.fn().mockResolvedValue(formData) } as never;
}

function makeInvalidFormDataRequest(): { formData: () => Promise<never> } {
  return { formData: vi.fn().mockRejectedValue(new Error("Invalid form data")) } as never;
}

function makeEmptyFormDataRequest(): { formData: () => Promise<FormData> } {
  const formData = new FormData();
  return { formData: vi.fn().mockResolvedValue(formData) } as never;
}

describe("uploadAvatarController", () => {
  const validFile = new File(["image-content"], "avatar.jpg", { type: "image/jpeg" });

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue(mockProfile);
  });

  it("returns { profile } with ProfileApi shape", async () => {
    const result = await uploadAvatarController({
      routeClient: fakeRouteClient,
      request: makeFormDataRequest(validFile) as never,
    });
    expect(result.profile).toBeDefined();
    expect(typeof result.profile.createdAt).toBe("string");
  });

  it("calls service with file, user, and routeClient", async () => {
    await uploadAvatarController({
      routeClient: fakeRouteClient,
      request: makeFormDataRequest(validFile) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      routeClient: fakeRouteClient,
      user: mockUser,
      file: validFile,
    });
  });

  it("gets the current user from route client", async () => {
    await uploadAvatarController({
      routeClient: fakeRouteClient,
      request: makeFormDataRequest(validFile) as never,
    });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("throws ValidationError when formData parsing fails", async () => {
    await expect(
      uploadAvatarController({
        routeClient: fakeRouteClient,
        request: makeInvalidFormDataRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when avatar is missing from FormData", async () => {
    await expect(
      uploadAvatarController({
        routeClient: fakeRouteClient,
        request: makeEmptyFormDataRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid controller params", async () => {
    await expect(uploadAvatarController({ routeClient: null, request: null } as never)).rejects.toThrow(ValidationError);
  });
});
