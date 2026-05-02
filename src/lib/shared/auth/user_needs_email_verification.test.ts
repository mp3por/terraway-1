/// <reference types="vitest/globals" />
/**
 * userNeedsEmailVerification Tests
 *
 * Tests the pure helper that determines if a user needs email verification.
 * Verifies:
 * - Returns true when no confirmed email AND pending email exists
 * - Returns false when email is already confirmed
 * - Returns false when no pending email
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { userNeedsEmailVerification } from "./user_needs_email_verification";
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

describe("userNeedsEmailVerification", () => {
  it("returns true when no confirmed email and pending email exists", () => {
    const user = new AuthUser({
      ...base,
      emailConfirmedAt: null,
      newEmail: "pending@example.com",
    });
    expect(userNeedsEmailVerification({ user })).toBe(true);
  });

  it("returns false when email is already confirmed", () => {
    const user = new AuthUser({
      ...base,
      emailConfirmedAt: new Date("2024-01-01T00:00:00Z"),
      newEmail: "pending@example.com",
    });
    expect(userNeedsEmailVerification({ user })).toBe(false);
  });

  it("returns false when no pending email and no confirmed email", () => {
    const user = new AuthUser({
      ...base,
      emailConfirmedAt: null,
      newEmail: null,
    });
    expect(userNeedsEmailVerification({ user })).toBe(false);
  });

  it("returns false when email is confirmed and no pending email", () => {
    const user = new AuthUser({
      ...base,
      emailConfirmedAt: new Date("2024-01-01T00:00:00Z"),
      newEmail: null,
    });
    expect(userNeedsEmailVerification({ user })).toBe(false);
  });

  it("detects pending email from userMetadata fallback", () => {
    const user = new AuthUser({
      ...base,
      emailConfirmedAt: null,
      newEmail: null,
      userMetadata: { new_email: "meta@example.com" },
    });
    expect(userNeedsEmailVerification({ user })).toBe(true);
  });
});
