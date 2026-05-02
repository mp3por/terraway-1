/// <reference types="vitest/globals" />
/**
 * createMergeTokenController Tests
 *
 * Tests the controller that creates a merge token for anonymous users.
 * Mocks: getCurrentAuthUserServerRouteRepository, createSupabaseAdminClientOrThrow,
 *        createMergeTokenServerRouteService
 * Verifies:
 * - Gets the current user from route client
 * - Creates admin client
 * - Calls service with user and adminClient
 * - Returns the token from service
 * - Throws ValidationError on invalid params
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

const fakeAdminClient = { admin: true } as never;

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

vi.mock("@server/services/auth/create_merge_token_server_route_service", () => ({
  createMergeTokenServerRouteService: mockService,
}));

import { createMergeTokenController } from "./create_merge_token_controller";

const fakeRouteClient = {} as never;

describe("createMergeTokenController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockCreateAdmin.mockReturnValue(fakeAdminClient);
    mockService.mockResolvedValue({ token: "generated-token" });
  });

  it("returns the token from service", async () => {
    const result = await createMergeTokenController({ routeClient: fakeRouteClient });
    expect(result).toEqual({ token: "generated-token" });
  });

  it("gets the current user from route client", async () => {
    await createMergeTokenController({ routeClient: fakeRouteClient });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeRouteClient });
  });

  it("creates admin client", async () => {
    await createMergeTokenController({ routeClient: fakeRouteClient });
    expect(mockCreateAdmin).toHaveBeenCalledTimes(1);
  });

  it("calls service with user and adminClient", async () => {
    await createMergeTokenController({ routeClient: fakeRouteClient });
    expect(mockService).toHaveBeenCalledWith({
      user: mockUser,
      adminClient: fakeAdminClient,
    });
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(createMergeTokenController({ routeClient: null } as never)).rejects.toThrow(ValidationError);
  });
});
