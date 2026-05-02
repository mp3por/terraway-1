/// <reference types="vitest/globals" />
/**
 * setPasswordController Tests
 *
 * Tests the controller that sets a password for a user.
 * Mocks: getCurrentAuthUserServerRouteRepository, setPasswordServerRouteService, NextRequest
 * Verifies:
 * - Parses body from request
 * - Validates body with passwordFormDataSchema
 * - Gets current user
 * - Calls service with password, user, routeClient
 * - Returns { profile }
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
  fullName: "Test User",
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

vi.mock("@server/services/auth/set_password_server_route_service", () => ({
  setPasswordServerRouteService: mockService,
}));

import { setPasswordController } from "./set_password_controller";

function makeRequest(body: unknown): { json: () => Promise<unknown> } {
  return { json: vi.fn().mockResolvedValue(body) } as never;
}

function makeInvalidRequest(): { json: () => Promise<never> } {
  return {
    json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
  } as never;
}

describe("setPasswordController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue({ profile: mockProfile });
  });

  it("returns { profile } from service", async () => {
    const result = await setPasswordController({
      routeClient: fakeRouteClient,
      request: makeRequest({ password: "newpassword123" }) as never,
    });
    expect(result).toEqual({ profile: mockProfile });
  });

  it("calls service with password, user, and routeClient", async () => {
    await setPasswordController({
      routeClient: fakeRouteClient,
      request: makeRequest({ password: "newpassword123" }) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      password: "newpassword123",
      user: mockUser,
      routeClient: fakeRouteClient,
    });
  });

  it("gets the current user from route client", async () => {
    await setPasswordController({
      routeClient: fakeRouteClient,
      request: makeRequest({ password: "newpassword123" }) as never,
    });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("throws ValidationError on invalid body (missing password)", async () => {
    await expect(
      setPasswordController({
        routeClient: fakeRouteClient,
        request: makeRequest({}) as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when request.json() fails", async () => {
    await expect(
      setPasswordController({
        routeClient: fakeRouteClient,
        request: makeInvalidRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid controller params", async () => {
    await expect(setPasswordController({ routeClient: null, request: null } as never)).rejects.toThrow(ValidationError);
  });
});
