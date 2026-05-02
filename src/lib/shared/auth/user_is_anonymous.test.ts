/// <reference types="vitest/globals" />
/**
 * userIsAnonymous, userIsNotAnonymousOrThrow, userIsAnonymousOrThrow Tests
 *
 * Tests the pure helpers that determine if a user is truly anonymous and
 * the guard functions that throw on assertion failure. Verifies:
 * - userIsAnonymous returns true for fully anonymous users
 * - userIsAnonymous returns false when isAnonymous is false
 * - userIsAnonymous returns false when user has email provider
 * - userIsAnonymous returns false when user has pending email
 * - userIsAnonymous returns false when user has confirmed email
 * - userIsNotAnonymousOrThrow throws UserMustNotBeAnonymousError for anonymous users
 * - userIsNotAnonymousOrThrow does not throw for non-anonymous users
 * - userIsAnonymousOrThrow throws UserMustBeAnonymousError for non-anonymous users
 * - userIsAnonymousOrThrow does not throw for anonymous users
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { UserMustBeAnonymousError } from "@shared/errors/user_must_be_anonymous_error";
import { UserMustNotBeAnonymousError } from "@shared/errors/user_must_not_be_anonymous_error";
import { userIsAnonymous, userIsNotAnonymousOrThrow, userIsAnonymousOrThrow } from "./user_is_anonymous";
import type { AuthUserShape } from "@shared/domain/auth_user/auth_user";

const base: AuthUserShape = {
  id: "u1",
  aud: "authenticated",
  userMetadata: {},
  createdAt: new Date("2024-01-01T00:00:00Z"),
  email: null,
  phone: null,
  role: null,
  updatedAt: null,
  confirmedAt: null,
  emailConfirmedAt: null,
  phoneConfirmedAt: null,
  lastSignInAt: null,
  isAnonymous: true,
  isSsoUser: false,
  identities: [],
  newEmail: null,
};

describe("userIsAnonymous", () => {
  it("returns true for a fully anonymous user", () => {
    const user = new AuthUser(base);
    expect(userIsAnonymous({ user })).toBe(true);
  });

  it("returns false when isAnonymous is false", () => {
    const user = new AuthUser({ ...base, isAnonymous: false });
    expect(userIsAnonymous({ user })).toBe(false);
  });

  it("returns false when isAnonymous is null", () => {
    const user = new AuthUser({ ...base, isAnonymous: null });
    expect(userIsAnonymous({ user })).toBe(false);
  });

  it("returns false when user has email provider identity", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      identities: [{ provider: "email" }],
    });
    expect(userIsAnonymous({ user })).toBe(false);
  });

  it("returns false when user has pending email (newEmail)", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      newEmail: "pending@example.com",
    });
    expect(userIsAnonymous({ user })).toBe(false);
  });

  it("returns false when user has pending email from userMetadata", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      userMetadata: { new_email: "meta@example.com" },
    });
    expect(userIsAnonymous({ user })).toBe(false);
  });

  it("returns false when user has confirmed email", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      emailConfirmedAt: new Date("2024-01-01T00:00:00Z"),
    });
    expect(userIsAnonymous({ user })).toBe(false);
  });
});

describe("userIsNotAnonymousOrThrow", () => {
  it("throws UserMustNotBeAnonymousError for anonymous user", () => {
    const user = new AuthUser(base);
    expect(() => userIsNotAnonymousOrThrow({ user })).toThrow(UserMustNotBeAnonymousError);
  });

  it("does not throw for non-anonymous user", () => {
    const user = new AuthUser({ ...base, isAnonymous: false });
    expect(() => userIsNotAnonymousOrThrow({ user })).not.toThrow();
  });

  it("does not throw for anonymous user with email provider", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      identities: [{ provider: "email" }],
    });
    expect(() => userIsNotAnonymousOrThrow({ user })).not.toThrow();
  });
});

describe("userIsAnonymousOrThrow", () => {
  it("does not throw for anonymous user", () => {
    const user = new AuthUser(base);
    expect(() => userIsAnonymousOrThrow({ user })).not.toThrow();
  });

  it("throws UserMustBeAnonymousError for non-anonymous user", () => {
    const user = new AuthUser({ ...base, isAnonymous: false });
    expect(() => userIsAnonymousOrThrow({ user })).toThrow(UserMustBeAnonymousError);
  });

  it("throws UserMustBeAnonymousError for user with email provider", () => {
    const user = new AuthUser({
      ...base,
      isAnonymous: true,
      identities: [{ provider: "email" }],
    });
    expect(() => userIsAnonymousOrThrow({ user })).toThrow(UserMustBeAnonymousError);
  });
});
