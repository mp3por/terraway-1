/// <reference types="vitest/globals" />
/**
 * Profile Read Model Tests
 *
 * Tests the Profile class (immutable domain model), shape validation,
 * and profileFromDatabase mapper. Verifies:
 * - Valid shape → frozen instance with correct properties
 * - Nullable fields handled correctly (null and non-null)
 * - Invalid shape → throws ValidationError
 * - Instance is frozen
 * - profileFromDatabase converts DB row (snake_case, string dates → camelCase, Date)
 * - profileFormDataSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { Profile, profileFromDatabase, profileFormDataSchema } from "./profile";
import type { ProfileShape } from "./profile";

const now = new Date("2024-06-01T12:00:00Z");
const later = new Date("2024-06-01T13:00:00Z");

const fullShape: ProfileShape = {
  id: "profile-1",
  fullName: "John Doe",
  avatarUrl: "https://example.com/avatar.jpg",
  email: "john@example.com",
  needsPassword: false,
  lastActivityAt: later,
  createdAt: now,
  updatedAt: later,
};

const minimalShape: ProfileShape = {
  id: "profile-2",
  fullName: null,
  avatarUrl: null,
  email: null,
  needsPassword: null,
  lastActivityAt: null,
  createdAt: now,
  updatedAt: now,
};

const fullRow = {
  id: "profile-1",
  full_name: "John Doe",
  avatar_url: "https://example.com/avatar.jpg",
  email: "john@example.com",
  needs_password: false,
  last_activity_at: "2024-06-01T13:00:00Z",
  created_at: "2024-06-01T12:00:00Z",
  updated_at: "2024-06-01T13:00:00Z",
};

const minimalRow = {
  id: "profile-2",
  full_name: null,
  avatar_url: null,
  email: null,
  needs_password: null,
  last_activity_at: null,
  created_at: "2024-06-01T12:00:00Z",
  updated_at: "2024-06-01T12:00:00Z",
};

describe("Profile", () => {
  it("constructs a valid instance with all fields populated", () => {
    const p = new Profile(fullShape);
    expect(p.id).toBe("profile-1");
    expect(p.fullName).toBe("John Doe");
    expect(p.avatarUrl).toBe("https://example.com/avatar.jpg");
    expect(p.email).toBe("john@example.com");
    expect(p.needsPassword).toBe(false);
    expect(p.lastActivityAt).toEqual(later);
    expect(p.createdAt).toEqual(now);
    expect(p.updatedAt).toEqual(later);
  });

  it("constructs a valid instance with all nullable fields null", () => {
    const p = new Profile(minimalShape);
    expect(p.id).toBe("profile-2");
    expect(p.fullName).toBeNull();
    expect(p.avatarUrl).toBeNull();
    expect(p.email).toBeNull();
    expect(p.needsPassword).toBeNull();
    expect(p.lastActivityAt).toBeNull();
  });

  it("freezes the instance", () => {
    const p = new Profile(fullShape);
    expect(Object.isFrozen(p)).toBe(true);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new Profile({ id: "x" } as ProfileShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new Profile({ ...fullShape, createdAt: "not a date" } as unknown as ProfileShape)).toThrow(ValidationError);
  });
});

describe("profileFormDataSchema", () => {
  it("validates a real Profile instance", () => {
    const p = new Profile(fullShape);
    const result = profileFormDataSchema.safeParse(p);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object with the same shape", () => {
    const result = profileFormDataSchema.safeParse(fullShape);
    expect(result.success).toBe(false);
  });
});

describe("profileFromDatabase", () => {
  it("converts a full DB row to Profile with Date objects", () => {
    const p = profileFromDatabase(fullRow);
    expect(p).toBeInstanceOf(Profile);
    expect(p.id).toBe("profile-1");
    expect(p.fullName).toBe("John Doe");
    expect(p.avatarUrl).toBe("https://example.com/avatar.jpg");
    expect(p.email).toBe("john@example.com");
    expect(p.needsPassword).toBe(false);
    expect(p.lastActivityAt).toBeInstanceOf(Date);
    expect(p.lastActivityAt?.toISOString()).toBe("2024-06-01T13:00:00.000Z");
    expect(p.createdAt).toBeInstanceOf(Date);
    expect(p.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
    expect(p.updatedAt).toBeInstanceOf(Date);
    expect(p.updatedAt.toISOString()).toBe("2024-06-01T13:00:00.000Z");
  });

  it("converts a minimal DB row, setting nullable fields to null", () => {
    const p = profileFromDatabase(minimalRow);
    expect(p).toBeInstanceOf(Profile);
    expect(p.fullName).toBeNull();
    expect(p.avatarUrl).toBeNull();
    expect(p.email).toBeNull();
    expect(p.needsPassword).toBeNull();
    expect(p.lastActivityAt).toBeNull();
  });

  it("throws ValidationError for invalid row", () => {
    expect(() => profileFromDatabase({ id: 123 } as never)).toThrow(ValidationError);
  });

  it("returns a frozen instance", () => {
    const p = profileFromDatabase(fullRow);
    expect(Object.isFrozen(p)).toBe(true);
  });
});
