/// <reference types="vitest/globals" />
/**
 * userHasEmailProvider Tests
 *
 * Tests the pure helper that checks if an AuthUser has an "email" provider identity.
 * Verifies:
 * - Returns true when identities include provider "email"
 * - Returns false when identities are empty
 * - Returns false when identities exist but none is "email"
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { userHasEmailProvider } from "./user_has_email_provider";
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

describe("userHasEmailProvider", () => {
  it("returns true when identities include email provider", () => {
    const user = new AuthUser({ ...base, identities: [{ provider: "email" }] });
    expect(userHasEmailProvider({ user })).toBe(true);
  });

  it("returns true when email provider is among multiple providers", () => {
    const user = new AuthUser({
      ...base,
      identities: [{ provider: "google" }, { provider: "email" }, { provider: "github" }],
    });
    expect(userHasEmailProvider({ user })).toBe(true);
  });

  it("returns false when identities are empty", () => {
    const user = new AuthUser({ ...base, identities: [] });
    expect(userHasEmailProvider({ user })).toBe(false);
  });

  it("returns false when no email provider exists", () => {
    const user = new AuthUser({
      ...base,
      identities: [{ provider: "google" }, { provider: "github" }],
    });
    expect(userHasEmailProvider({ user })).toBe(false);
  });
});
