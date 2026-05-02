/// <reference types="vitest/globals" />
/**
 * userGetPendingEmail Tests
 *
 * Tests the pure helper that extracts a pending email from various AuthUser fields.
 * Verifies:
 * - Returns newEmail when set
 * - Falls back to userMetadata new_email, email_change, email_change_to
 * - Returns null when no pending email found
 * - Trims whitespace from candidates
 * - Skips empty strings
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { userGetPendingEmail } from "./user_get_pending_email";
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

describe("userGetPendingEmail", () => {
  it("returns newEmail when set", () => {
    const user = new AuthUser({ ...base, newEmail: "new@example.com" });
    expect(userGetPendingEmail({ user })).toBe("new@example.com");
  });

  it("falls back to userMetadata.new_email", () => {
    const user = new AuthUser({
      ...base,
      newEmail: null,
      userMetadata: { new_email: "meta@example.com" },
    });
    expect(userGetPendingEmail({ user })).toBe("meta@example.com");
  });

  it("falls back to userMetadata.email_change", () => {
    const user = new AuthUser({
      ...base,
      newEmail: null,
      userMetadata: { email_change: "change@example.com" },
    });
    expect(userGetPendingEmail({ user })).toBe("change@example.com");
  });

  it("falls back to userMetadata.email_change_to", () => {
    const user = new AuthUser({
      ...base,
      newEmail: null,
      userMetadata: { email_change_to: "changeto@example.com" },
    });
    expect(userGetPendingEmail({ user })).toBe("changeto@example.com");
  });

  it("returns null when no candidate is set", () => {
    const user = new AuthUser(base);
    expect(userGetPendingEmail({ user })).toBeNull();
  });

  it("trims whitespace from candidates", () => {
    const user = new AuthUser({ ...base, newEmail: "  padded@example.com  " });
    expect(userGetPendingEmail({ user })).toBe("padded@example.com");
  });

  it("skips empty strings and whitespace-only strings", () => {
    const user = new AuthUser({
      ...base,
      newEmail: "   ",
      userMetadata: { new_email: "", email_change: "  ", email_change_to: "valid@example.com" },
    });
    expect(userGetPendingEmail({ user })).toBe("valid@example.com");
  });

  it("prefers newEmail over userMetadata candidates", () => {
    const user = new AuthUser({
      ...base,
      newEmail: "first@example.com",
      userMetadata: { new_email: "second@example.com" },
    });
    expect(userGetPendingEmail({ user })).toBe("first@example.com");
  });
});
