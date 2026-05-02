/// <reference types="vitest/globals" />
/**
 * mergeDataController Tests
 *
 * Tests the controller that merges anonymous user data into a real user.
 * Mocks: getCurrentAuthUserServerRouteRepository, createSupabaseAdminClientOrThrow,
 *        mergeAnonymousUserIntoUserServerRouteService, NextRequest
 * Verifies:
 * - Parses body from request
 * - Validates body with mergeDataBodySchema
 * - Gets current user
 * - Creates admin client
 * - Calls merge service with correct params
 * - Returns { success: true, merged }
 * - Throws ValidationError on invalid body
 * - Throws ValidationError when body parsing fails
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { ValidationError } from "@shared/errors/validation_error";

const mockUser = new AuthUser({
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

const fakeAdminClient = { admin: true } as never;
const fakeRouteClient = {} as never;

const { mockGetUser, mockCreateAdmin, mockService } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockCreateAdmin: vi.fn(),
  mockService: vi.fn(),
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_route_repository", () => ({
  getCurrentAuthUserServerRouteRepository: mockGetUser,
}));

vi.mock("@server/supabase/client_server_admin", () => ({
  createSupabaseAdminClientOrThrow: mockCreateAdmin,
}));

vi.mock("@server/services/auth/merge_anonymous_user_into_user_server_route_service", () => ({
  mergeAnonymousUserIntoUserServerRouteService: mockService,
}));

import { mergeDataController } from "./merge_data_controller";

function makeRequest(body: unknown): { json: () => Promise<unknown> } {
  return { json: vi.fn().mockResolvedValue(body) } as never;
}

function makeInvalidRequest(): { json: () => Promise<never> } {
  return {
    json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
  } as never;
}

describe("mergeDataController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockCreateAdmin.mockReturnValue(fakeAdminClient);
    mockService.mockResolvedValue({ merged: true });
  });

  it("returns { success: true, merged: true } on successful merge", async () => {
    const result = await mergeDataController({
      routeClient: fakeRouteClient,
      request: makeRequest({ token: "valid-token" }) as never,
    });
    expect(result).toEqual({ success: true, merged: true });
  });

  it("returns { success: true, merged: false } when nothing to merge", async () => {
    mockService.mockResolvedValue({ merged: false });
    const result = await mergeDataController({
      routeClient: fakeRouteClient,
      request: makeRequest({ token: "valid-token" }) as never,
    });
    expect(result).toEqual({ success: true, merged: false });
  });

  it("calls merge service with correct params", async () => {
    await mergeDataController({
      routeClient: fakeRouteClient,
      request: makeRequest({ token: "valid-token" }) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      token: "valid-token",
      user: mockUser,
      adminClient: fakeAdminClient,
      routeClient: fakeRouteClient,
    });
  });

  it("throws ValidationError on invalid body (missing token)", async () => {
    await expect(
      mergeDataController({
        routeClient: fakeRouteClient,
        request: makeRequest({}) as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when request.json() fails", async () => {
    await expect(
      mergeDataController({
        routeClient: fakeRouteClient,
        request: makeInvalidRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError on invalid controller params", async () => {
    await expect(mergeDataController({ routeClient: null, request: null } as never)).rejects.toThrow(ValidationError);
  });
});
