/// <reference types="vitest/globals" />
/**
 * Profile API Model Tests
 *
 * Tests profileToApi and profileFromApi roundtrip. Verifies:
 * - profileToApi converts Date → ISO string, preserves primitives
 * - profileToApi handles nullable date fields (null stays null)
 * - profileFromApi validates unknown input and returns Profile with Dates
 * - profileFromApi rejects invalid data
 * - Roundtrip: domain → API → domain preserves values
 */
import { ValidationError } from "@shared/errors/validation_error";
import { Profile } from "./profile";
import { profileToApi, profileFromApi } from "./profile_api";
import type { ProfileShape } from "./profile";
import type { ProfileApi } from "./profile_api";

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

describe("profileToApi", () => {
  it("converts all Date fields to ISO strings", () => {
    const profile = new Profile(fullShape);
    const api = profileToApi(profile);
    expect(api.id).toBe("profile-1");
    expect(api.fullName).toBe("John Doe");
    expect(api.avatarUrl).toBe("https://example.com/avatar.jpg");
    expect(api.email).toBe("john@example.com");
    expect(api.needsPassword).toBe(false);
    expect(api.lastActivityAt).toBe("2024-06-01T13:00:00.000Z");
    expect(api.createdAt).toBe("2024-06-01T12:00:00.000Z");
    expect(api.updatedAt).toBe("2024-06-01T13:00:00.000Z");
  });

  it("converts nullable Date fields to null when null", () => {
    const profile = new Profile(minimalShape);
    const api = profileToApi(profile);
    expect(api.fullName).toBeNull();
    expect(api.avatarUrl).toBeNull();
    expect(api.email).toBeNull();
    expect(api.needsPassword).toBeNull();
    expect(api.lastActivityAt).toBeNull();
  });
});

describe("profileFromApi", () => {
  it("validates and converts API data to Profile with Date objects", () => {
    const apiData: ProfileApi = {
      id: "profile-1",
      fullName: "John Doe",
      avatarUrl: "https://example.com/avatar.jpg",
      email: "john@example.com",
      needsPassword: false,
      lastActivityAt: "2024-06-01T13:00:00.000Z",
      createdAt: "2024-06-01T12:00:00.000Z",
      updatedAt: "2024-06-01T13:00:00.000Z",
    };
    const profile = profileFromApi(apiData);
    expect(profile).toBeInstanceOf(Profile);
    expect(profile.id).toBe("profile-1");
    expect(profile.fullName).toBe("John Doe");
    expect(profile.createdAt).toBeInstanceOf(Date);
    expect(profile.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
    expect(profile.lastActivityAt).toBeInstanceOf(Date);
    expect(profile.lastActivityAt?.toISOString()).toBe("2024-06-01T13:00:00.000Z");
  });

  it("handles null date fields in API data", () => {
    const apiData: ProfileApi = {
      id: "profile-2",
      fullName: null,
      avatarUrl: null,
      email: null,
      needsPassword: null,
      lastActivityAt: null,
      createdAt: "2024-06-01T12:00:00.000Z",
      updatedAt: "2024-06-01T12:00:00.000Z",
    };
    const profile = profileFromApi(apiData);
    expect(profile).toBeInstanceOf(Profile);
    expect(profile.lastActivityAt).toBeNull();
    expect(profile.fullName).toBeNull();
  });

  it("throws ValidationError for invalid data", () => {
    expect(() => profileFromApi({ id: 123 })).toThrow(ValidationError);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => profileFromApi({})).toThrow(ValidationError);
  });
});

describe("profile API roundtrip", () => {
  it("domain → API → domain preserves all values", () => {
    const original = new Profile(fullShape);
    const api = profileToApi(original);
    const restored = profileFromApi(api);

    expect(restored).toBeInstanceOf(Profile);
    expect(restored.id).toBe(original.id);
    expect(restored.fullName).toBe(original.fullName);
    expect(restored.avatarUrl).toBe(original.avatarUrl);
    expect(restored.email).toBe(original.email);
    expect(restored.needsPassword).toBe(original.needsPassword);
    expect(restored.lastActivityAt?.toISOString()).toBe(original.lastActivityAt?.toISOString());
    expect(restored.createdAt.toISOString()).toBe(original.createdAt.toISOString());
    expect(restored.updatedAt.toISOString()).toBe(original.updatedAt.toISOString());
  });

  it("roundtrip preserves null values", () => {
    const original = new Profile(minimalShape);
    const api = profileToApi(original);
    const restored = profileFromApi(api);

    expect(restored.fullName).toBeNull();
    expect(restored.avatarUrl).toBeNull();
    expect(restored.email).toBeNull();
    expect(restored.needsPassword).toBeNull();
    expect(restored.lastActivityAt).toBeNull();
  });
});
