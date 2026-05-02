/// <reference types="vitest/globals" />
/**
 * updateProfileController Tests
 *
 * Tests the controller that updates a user's profile.
 * Mocks: getCurrentAuthUserServerRouteRepository, updateProfileServerRouteService, profileToApi
 * Verifies:
 * - Parses body from request
 * - Validates body with profileFormDataSchema
 * - Gets current user
 * - Calls service with fullName, user, routeClient
 * - Returns { profile: ProfileApi }
 * - Throws ValidationError on invalid body
 * - Throws ValidationError when body parsing fails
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
  fullName: "Updated Name",
  avatarUrl: null,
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

vi.mock("@server/services/profile/update_profile_server_route_service", () => ({
  updateProfileServerRouteService: mockService,
}));

import { updateProfileController } from "./update_profile_controller";

function makeRequest(body: unknown): { json: () => Promise<unknown> } {
  return { json: vi.fn().mockResolvedValue(body) } as never;
}

function makeInvalidRequest(): { json: () => Promise<never> } {
  return { json: vi.fn().mockRejectedValue(new Error("Invalid JSON")) } as never;
}

describe("updateProfileController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue(mockProfile);
  });

  it("returns { profile } with ProfileApi shape", async () => {
    const result = await updateProfileController({
      routeClient: fakeRouteClient,
      request: makeRequest({ fullName: "Updated Name" }) as never,
    });
    expect(result.profile).toBeDefined();
    // ProfileApi has string dates, not Date objects
    expect(typeof result.profile.createdAt).toBe("string");
  });

  it("calls service with fullName, user, and routeClient", async () => {
    await updateProfileController({
      routeClient: fakeRouteClient,
      request: makeRequest({ fullName: "Updated Name" }) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      routeClient: fakeRouteClient,
      user: mockUser,
      fullName: "Updated Name",
    });
  });

  it("gets the current user from route client", async () => {
    await updateProfileController({
      routeClient: fakeRouteClient,
      request: makeRequest({ fullName: "Updated Name" }) as never,
    });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("throws ValidationError on invalid body (missing fullName)", async () => {
    await expect(
      updateProfileController({
        routeClient: fakeRouteClient,
        request: makeRequest({}) as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when request.json() fails", async () => {
    await expect(
      updateProfileController({
        routeClient: fakeRouteClient,
        request: makeInvalidRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid controller params", async () => {
    await expect(updateProfileController({ routeClient: null, request: null } as never)).rejects.toThrow(ValidationError);
  });
});
