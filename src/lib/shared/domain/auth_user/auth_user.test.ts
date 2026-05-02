/// <reference types="vitest/globals" />
/**
 * AuthUser Read Model Tests
 *
 * Tests the AuthUser class (immutable domain model), shape validation,
 * and authUserFromAuth mapper. Verifies:
 * - Valid shape → frozen instance with correct properties
 * - Nullable fields handled correctly (null and non-null)
 * - Invalid shape → throws ValidationError
 * - Instance is frozen
 * - authUserFromAuth converts Supabase User row (snake_case, string dates → camelCase, Date)
 * - Optional row fields default to null or [] in the mapper
 * - authUserSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { AuthUser, authUserFromAuth, authUserSchema } from "./auth_user";
import type { AuthUserShape } from "./auth_user";

const now = new Date("2024-06-01T12:00:00Z");
const later = new Date("2024-06-01T13:00:00Z");

const validShape: AuthUserShape = {
  id: "user-1",
  aud: "authenticated",
  userMetadata: { name: "Test" },
  createdAt: now,
  email: "test@example.com",
  phone: "+1234567890",
  role: "authenticated",
  updatedAt: later,
  confirmedAt: now,
  emailConfirmedAt: now,
  phoneConfirmedAt: null,
  lastSignInAt: later,
  isAnonymous: false,
  isSsoUser: false,
  identities: [{ provider: "email" }],
  newEmail: null,
};

const minimalShape: AuthUserShape = {
  id: "user-2",
  aud: "authenticated",
  userMetadata: {},
  createdAt: now,
  email: null,
  phone: null,
  role: null,
  updatedAt: null,
  confirmedAt: null,
  emailConfirmedAt: null,
  phoneConfirmedAt: null,
  lastSignInAt: null,
  isAnonymous: null,
  isSsoUser: null,
  identities: [],
  newEmail: null,
};

const fullSupabaseUser = {
  id: "user-1",
  aud: "authenticated",
  app_metadata: { provider: "email" },
  user_metadata: { name: "Test" },
  created_at: "2024-06-01T12:00:00Z",
  email: "test@example.com",
  phone: "+1234567890",
  role: "authenticated",
  updated_at: "2024-06-01T13:00:00Z",
  confirmed_at: "2024-06-01T12:00:00Z",
  email_confirmed_at: "2024-06-01T12:00:00Z",
  phone_confirmed_at: "2024-06-01T12:00:00Z",
  last_sign_in_at: "2024-06-01T13:00:00Z",
  is_anonymous: false,
  is_sso_user: false,
  identities: [{ provider: "email" }],
  new_email: "new@example.com",
};

const minimalSupabaseUser = {
  id: "user-2",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2024-06-01T12:00:00Z",
};

describe("AuthUser", () => {
  it("constructs a valid instance with all fields populated", () => {
    const user = new AuthUser(validShape);
    expect(user.id).toBe("user-1");
    expect(user.aud).toBe("authenticated");
    expect(user.userMetadata).toEqual({ name: "Test" });
    expect(user.createdAt).toEqual(now);
    expect(user.email).toBe("test@example.com");
    expect(user.phone).toBe("+1234567890");
    expect(user.role).toBe("authenticated");
    expect(user.updatedAt).toEqual(later);
    expect(user.confirmedAt).toEqual(now);
    expect(user.emailConfirmedAt).toEqual(now);
    expect(user.phoneConfirmedAt).toBeNull();
    expect(user.lastSignInAt).toEqual(later);
    expect(user.isAnonymous).toBe(false);
    expect(user.isSsoUser).toBe(false);
    expect(user.identities).toEqual([{ provider: "email" }]);
    expect(user.newEmail).toBeNull();
  });

  it("constructs a valid instance with all nullable fields null", () => {
    const user = new AuthUser(minimalShape);
    expect(user.id).toBe("user-2");
    expect(user.email).toBeNull();
    expect(user.phone).toBeNull();
    expect(user.role).toBeNull();
    expect(user.updatedAt).toBeNull();
    expect(user.confirmedAt).toBeNull();
    expect(user.emailConfirmedAt).toBeNull();
    expect(user.phoneConfirmedAt).toBeNull();
    expect(user.lastSignInAt).toBeNull();
    expect(user.isAnonymous).toBeNull();
    expect(user.isSsoUser).toBeNull();
    expect(user.identities).toEqual([]);
    expect(user.newEmail).toBeNull();
  });

  it("freezes the instance", () => {
    const user = new AuthUser(validShape);
    expect(Object.isFrozen(user)).toBe(true);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new AuthUser({ id: "x" } as AuthUserShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new AuthUser({ ...validShape, createdAt: "not a date" } as unknown as AuthUserShape)).toThrow(ValidationError);
  });
});

describe("authUserSchema", () => {
  it("validates a real AuthUser instance", () => {
    const user = new AuthUser(validShape);
    const result = authUserSchema.safeParse(user);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object with the same shape", () => {
    const result = authUserSchema.safeParse(validShape);
    expect(result.success).toBe(false);
  });
});

describe("authUserFromAuth", () => {
  it("converts a full Supabase User to AuthUser with Date objects", () => {
    const user = authUserFromAuth(fullSupabaseUser as never);
    expect(user).toBeInstanceOf(AuthUser);
    expect(user.id).toBe("user-1");
    expect(user.aud).toBe("authenticated");
    expect(user.userMetadata).toEqual({ name: "Test" });
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
    expect(user.email).toBe("test@example.com");
    expect(user.phone).toBe("+1234567890");
    expect(user.role).toBe("authenticated");
    expect(user.updatedAt).toBeInstanceOf(Date);
    expect(user.confirmedAt).toBeInstanceOf(Date);
    expect(user.emailConfirmedAt).toBeInstanceOf(Date);
    expect(user.phoneConfirmedAt).toBeInstanceOf(Date);
    expect(user.lastSignInAt).toBeInstanceOf(Date);
    expect(user.isAnonymous).toBe(false);
    expect(user.isSsoUser).toBe(false);
    expect(user.identities).toEqual([{ provider: "email" }]);
    expect(user.newEmail).toBe("new@example.com");
  });

  it("converts a minimal Supabase User, defaulting optional fields to null/[]", () => {
    const user = authUserFromAuth(minimalSupabaseUser as never);
    expect(user).toBeInstanceOf(AuthUser);
    expect(user.id).toBe("user-2");
    expect(user.email).toBeNull();
    expect(user.phone).toBeNull();
    expect(user.role).toBeNull();
    expect(user.updatedAt).toBeNull();
    expect(user.confirmedAt).toBeNull();
    expect(user.emailConfirmedAt).toBeNull();
    expect(user.phoneConfirmedAt).toBeNull();
    expect(user.lastSignInAt).toBeNull();
    expect(user.isAnonymous).toBeNull();
    expect(user.isSsoUser).toBeNull();
    expect(user.identities).toEqual([]);
    expect(user.newEmail).toBeNull();
  });

  it("throws ValidationError for invalid row", () => {
    expect(() => authUserFromAuth({ id: 123 } as never)).toThrow(ValidationError);
  });

  it("returns a frozen instance", () => {
    const user = authUserFromAuth(fullSupabaseUser as never);
    expect(Object.isFrozen(user)).toBe(true);
  });
});
