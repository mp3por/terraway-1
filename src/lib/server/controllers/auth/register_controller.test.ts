/// <reference types="vitest/globals" />
/**
 * registerController Tests
 *
 * Tests the controller that registers an anonymous user (upgrades to email).
 * Mocks: getCurrentAuthUserServerRouteRepository, registerServerRouteService, NextRequest
 * Verifies:
 * - Parses body from request
 * - Validates body with registerFormDataSchema
 * - Gets current user
 * - Calls register service with email, fullName, user, routeClient, emailRedirectTo
 * - Constructs emailRedirectTo from request origin
 * - Returns { user }
 * - Throws ValidationError on invalid body
 * - Throws ValidationError when body parsing fails
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { ValidationError } from "@shared/errors/validation_error";

const mockUser = new AuthUser({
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

const mockRegisteredUser = new AuthUser({
  id: "anon-user-1",
  aud: "authenticated",
  userMetadata: { full_name: "Test User" },
  createdAt: new Date("2024-01-01"),
  email: "test@test.com",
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

const fakeRouteClient = {} as never;

const { mockGetUser, mockService } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockService: vi.fn(),
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_route_repository", () => ({
  getCurrentAuthUserServerRouteRepository: mockGetUser,
}));

vi.mock("@server/services/auth/register_server_route_service", () => ({
  registerServerRouteService: mockService,
}));

import { registerController } from "./register_controller";

function makeRequest(body: unknown): { json: () => Promise<unknown>; nextUrl: { origin: string } } {
  return {
    json: vi.fn().mockResolvedValue(body),
    nextUrl: { origin: "https://app.foodobox.com" },
  } as never;
}

function makeInvalidRequest(): { json: () => Promise<never>; nextUrl: { origin: string } } {
  return {
    json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
    nextUrl: { origin: "https://app.foodobox.com" },
  } as never;
}

describe("registerController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue({ user: mockRegisteredUser });
  });

  it("returns { user } from service", async () => {
    const result = await registerController({
      routeClient: fakeRouteClient,
      request: makeRequest({ email: "test@test.com", fullName: "Test User" }) as never,
    });
    expect(result).toEqual({ user: mockRegisteredUser });
  });

  it("calls register service with correct params including emailRedirectTo", async () => {
    await registerController({
      routeClient: fakeRouteClient,
      request: makeRequest({ email: "test@test.com", fullName: "Test User" }) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      email: "test@test.com",
      fullName: "Test User",
      user: mockUser,
      routeClient: fakeRouteClient,
      emailRedirectTo: "https://app.foodobox.com/profile?refresh=true",
    });
  });

  it("gets the current user from route client", async () => {
    await registerController({
      routeClient: fakeRouteClient,
      request: makeRequest({ email: "test@test.com", fullName: "Test User" }) as never,
    });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("throws ValidationError on invalid body (missing fields)", async () => {
    await expect(
      registerController({
        routeClient: fakeRouteClient,
        request: makeRequest({}) as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when request.json() fails", async () => {
    await expect(
      registerController({
        routeClient: fakeRouteClient,
        request: makeInvalidRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid controller params", async () => {
    await expect(registerController({ routeClient: null, request: null } as never)).rejects.toThrow(ValidationError);
  });
});
