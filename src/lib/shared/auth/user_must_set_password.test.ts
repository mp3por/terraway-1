/// <reference types="vitest/globals" />
/**
 * userMustSetPassword Tests
 *
 * Tests the pure helper that determines if a user must set a password.
 * Verifies:
 * - Returns true when user has email provider, confirmed email, and profile.needsPassword is true
 * - Returns false when profile.needsPassword is false
 * - Returns false when user has no email provider
 * - Returns false when user's email is not confirmed
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { Profile } from "@shared/domain/profile/profile";
import { userMustSetPassword } from "./user_must_set_password";
import type { AuthUserShape } from "@shared/domain/auth_user/auth_user";
import type { ProfileShape } from "@shared/domain/profile/profile";

const now = new Date("2024-01-01T00:00:00Z");

const baseUser: AuthUserShape = {
  id: "u1",
  aud: "authenticated",
  userMetadata: {},
  createdAt: now,
  email: "test@example.com",
  phone: null,
  role: null,
  updatedAt: null,
  confirmedAt: null,
  emailConfirmedAt: now,
  phoneConfirmedAt: null,
  lastSignInAt: null,
  isAnonymous: false,
  isSsoUser: false,
  identities: [{ provider: "email" }],
  newEmail: null,
};

const baseProfile: ProfileShape = {
  id: "u1",
  fullName: "Test",
  avatarUrl: null,
  email: "test@example.com",
  needsPassword: true,
  lastActivityAt: null,
  createdAt: now,
  updatedAt: now,
};

describe("userMustSetPassword", () => {
  it("returns true when user has email provider, confirmed email, and needsPassword is true", () => {
    const user = new AuthUser(baseUser);
    const profile = new Profile(baseProfile);
    expect(userMustSetPassword({ user, profile })).toBe(true);
  });

  it("returns false when needsPassword is false", () => {
    const user = new AuthUser(baseUser);
    const profile = new Profile({ ...baseProfile, needsPassword: false });
    expect(userMustSetPassword({ user, profile })).toBe(false);
  });

  it("returns false when needsPassword is null", () => {
    const user = new AuthUser(baseUser);
    const profile = new Profile({ ...baseProfile, needsPassword: null });
    expect(userMustSetPassword({ user, profile })).toBe(false);
  });

  it("returns false when user has no email provider", () => {
    const user = new AuthUser({ ...baseUser, identities: [{ provider: "google" }] });
    const profile = new Profile(baseProfile);
    expect(userMustSetPassword({ user, profile })).toBe(false);
  });

  it("returns false when user has no identities", () => {
    const user = new AuthUser({ ...baseUser, identities: [] });
    const profile = new Profile(baseProfile);
    expect(userMustSetPassword({ user, profile })).toBe(false);
  });

  it("returns false when user email is not confirmed", () => {
    const user = new AuthUser({ ...baseUser, emailConfirmedAt: null });
    const profile = new Profile(baseProfile);
    expect(userMustSetPassword({ user, profile })).toBe(false);
  });
});
