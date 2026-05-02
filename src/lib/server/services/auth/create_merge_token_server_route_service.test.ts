/// <reference types="vitest/globals" />
/**
 * createMergeTokenServerRouteService Tests
 *
 * Tests the service that creates a merge token for an anonymous user.
 * Mocks: crypto.randomBytes, deleteMergeTokensByAnonymousUserIdAdminRepository,
 *        createMergeTokenAdminRepository, userIsAnonymousOrThrow
 * Verifies:
 * - Validates user is anonymous
 * - Deletes existing merge tokens for the user
 * - Creates a new merge token with correct shape
 * - Returns the generated token string
 * - Throws ValidationError on invalid params
 * - Throws UserMustBeAnonymousError when user is not anonymous
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { MergeTokenWrite } from "@shared/domain/merge_token/merge_token_write";
import { UserMustBeAnonymousError } from "@shared/errors/user_must_be_anonymous_error";
import { ValidationError } from "@shared/errors/validation_error";

const { mockDeleteTokens, mockCreateToken, mockRandomBytes } = vi.hoisted(() => ({
  mockDeleteTokens: vi.fn().mockResolvedValue(undefined),
  mockCreateToken: vi.fn().mockResolvedValue(undefined),
  mockRandomBytes: vi.fn().mockReturnValue({ toString: () => "abc123hex" }),
}));

vi.mock(import("crypto"), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: { ...actual, randomBytes: mockRandomBytes },
    randomBytes: mockRandomBytes,
  };
});

vi.mock("@server/repositories/merge_token/delete_merge_tokens_by_anonymous_user_id_admin_repository", () => ({
  deleteMergeTokensByAnonymousUserIdAdminRepository: mockDeleteTokens,
}));

vi.mock("@server/repositories/merge_token/create_merge_token_admin_repository", () => ({
  createMergeTokenAdminRepository: mockCreateToken,
}));

import { createMergeTokenServerRouteService } from "./create_merge_token_server_route_service";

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

const fakeAdminClient = {} as never;

describe("createMergeTokenServerRouteService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the generated token string", async () => {
    const result = await createMergeTokenServerRouteService({
      user: makeAnonUser(),
      adminClient: fakeAdminClient,
    });
    expect(result).toEqual({ token: "abc123hex" });
  });

  it("deletes existing merge tokens for the user", async () => {
    await createMergeTokenServerRouteService({
      user: makeAnonUser(),
      adminClient: fakeAdminClient,
    });
    expect(mockDeleteTokens).toHaveBeenCalledWith({
      anonymousUserId: "anon-user-1",
      adminClient: fakeAdminClient,
    });
  });

  it("creates a new merge token with correct shape", async () => {
    await createMergeTokenServerRouteService({
      user: makeAnonUser(),
      adminClient: fakeAdminClient,
    });
    expect(mockCreateToken).toHaveBeenCalledTimes(1);
    const callArgs = mockCreateToken.mock.calls[0]?.[0] as { adminClient: unknown; mergeToken: MergeTokenWrite };
    expect(callArgs.adminClient).toBe(fakeAdminClient);
    expect(callArgs.mergeToken).toBeInstanceOf(MergeTokenWrite);
    expect(callArgs.mergeToken.token).toBe("abc123hex");
    expect(callArgs.mergeToken.anonymousUserId).toBe("anon-user-1");
  });

  it("calls randomBytes with 32", async () => {
    await createMergeTokenServerRouteService({
      user: makeAnonUser(),
      adminClient: fakeAdminClient,
    });
    expect(mockRandomBytes).toHaveBeenCalledWith(32);
  });

  it("throws UserMustBeAnonymousError when user is not anonymous", async () => {
    await expect(
      createMergeTokenServerRouteService({
        user: makeNonAnonUser(),
        adminClient: fakeAdminClient,
      })
    ).rejects.toThrow(UserMustBeAnonymousError);
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(createMergeTokenServerRouteService({ user: null, adminClient: null } as never)).rejects.toThrow(ValidationError);
  });

  it("deletes tokens before creating a new one", async () => {
    const callOrder: string[] = [];
    mockDeleteTokens.mockImplementation(async () => {
      callOrder.push("delete");
    });
    mockCreateToken.mockImplementation(async () => {
      callOrder.push("create");
    });

    await createMergeTokenServerRouteService({
      user: makeAnonUser(),
      adminClient: fakeAdminClient,
    });

    expect(callOrder).toEqual(["delete", "create"]);
  });
});
