/// <reference types="vitest/globals" />
/**
 * AuthUser API Model Tests
 *
 * Tests authUserToApi and authUserFromApi roundtrip. Verifies:
 * - authUserToApi converts Date → ISO string, preserves primitives
 * - authUserToApi handles nullable date fields (null stays null)
 * - authUserFromApi validates unknown input and returns AuthUser with Dates
 * - authUserFromApi rejects invalid data
 * - Roundtrip: domain → API → domain preserves values
 */
import { ValidationError } from "@shared/errors/validation_error";
import { AuthUser } from "./auth_user";
import { authUserToApi, authUserFromApi } from "./auth_user_api";
import type { AuthUserShape } from "./auth_user";
import type { AuthUserApi } from "./auth_user_api";

const now = new Date("2024-06-01T12:00:00Z");
const later = new Date("2024-06-01T13:00:00Z");

const fullShape: AuthUserShape = {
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
  phoneConfirmedAt: later,
  lastSignInAt: later,
  isAnonymous: false,
  isSsoUser: false,
  identities: [{ provider: "email" }, { provider: "google" }],
  newEmail: "new@example.com",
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

describe("authUserToApi", () => {
  it("converts all Date fields to ISO strings", () => {
    const user = new AuthUser(fullShape);
    const api = authUserToApi(user);
    expect(api.id).toBe("user-1");
    expect(api.aud).toBe("authenticated");
    expect(api.userMetadata).toEqual({ name: "Test" });
    expect(api.createdAt).toBe("2024-06-01T12:00:00.000Z");
    expect(api.updatedAt).toBe("2024-06-01T13:00:00.000Z");
    expect(api.confirmedAt).toBe("2024-06-01T12:00:00.000Z");
    expect(api.emailConfirmedAt).toBe("2024-06-01T12:00:00.000Z");
    expect(api.phoneConfirmedAt).toBe("2024-06-01T13:00:00.000Z");
    expect(api.lastSignInAt).toBe("2024-06-01T13:00:00.000Z");
    expect(api.email).toBe("test@example.com");
    expect(api.phone).toBe("+1234567890");
    expect(api.role).toBe("authenticated");
    expect(api.isAnonymous).toBe(false);
    expect(api.isSsoUser).toBe(false);
    expect(api.identities).toEqual([{ provider: "email" }, { provider: "google" }]);
    expect(api.newEmail).toBe("new@example.com");
  });

  it("converts nullable Date fields to null when null", () => {
    const user = new AuthUser(minimalShape);
    const api = authUserToApi(user);
    expect(api.updatedAt).toBeNull();
    expect(api.confirmedAt).toBeNull();
    expect(api.emailConfirmedAt).toBeNull();
    expect(api.phoneConfirmedAt).toBeNull();
    expect(api.lastSignInAt).toBeNull();
    expect(api.email).toBeNull();
    expect(api.phone).toBeNull();
    expect(api.role).toBeNull();
    expect(api.isAnonymous).toBeNull();
    expect(api.isSsoUser).toBeNull();
    expect(api.identities).toEqual([]);
    expect(api.newEmail).toBeNull();
  });
});

describe("authUserFromApi", () => {
  it("validates and converts API data to AuthUser with Date objects", () => {
    const apiData: AuthUserApi = {
      id: "user-1",
      aud: "authenticated",
      userMetadata: { name: "Test" },
      createdAt: "2024-06-01T12:00:00.000Z",
      email: "test@example.com",
      phone: "+1234567890",
      role: "authenticated",
      updatedAt: "2024-06-01T13:00:00.000Z",
      confirmedAt: "2024-06-01T12:00:00.000Z",
      emailConfirmedAt: "2024-06-01T12:00:00.000Z",
      phoneConfirmedAt: "2024-06-01T13:00:00.000Z",
      lastSignInAt: "2024-06-01T13:00:00.000Z",
      isAnonymous: false,
      isSsoUser: false,
      identities: [{ provider: "email" }],
      newEmail: "new@example.com",
    };
    const user = authUserFromApi(apiData);
    expect(user).toBeInstanceOf(AuthUser);
    expect(user.id).toBe("user-1");
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
    expect(user.updatedAt).toBeInstanceOf(Date);
    expect(user.email).toBe("test@example.com");
    expect(user.newEmail).toBe("new@example.com");
  });

  it("handles null date fields in API data", () => {
    const apiData: AuthUserApi = {
      id: "user-2",
      aud: "authenticated",
      userMetadata: {},
      createdAt: "2024-06-01T12:00:00.000Z",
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
    const user = authUserFromApi(apiData);
    expect(user).toBeInstanceOf(AuthUser);
    expect(user.updatedAt).toBeNull();
    expect(user.confirmedAt).toBeNull();
    expect(user.email).toBeNull();
    expect(user.identities).toEqual([]);
  });

  it("throws ValidationError for invalid data", () => {
    expect(() => authUserFromApi({ id: 123 })).toThrow(ValidationError);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => authUserFromApi({})).toThrow(ValidationError);
  });
});

describe("authUser API roundtrip", () => {
  it("domain → API → domain preserves all values", () => {
    const original = new AuthUser(fullShape);
    const api = authUserToApi(original);
    const restored = authUserFromApi(api);

    expect(restored).toBeInstanceOf(AuthUser);
    expect(restored.id).toBe(original.id);
    expect(restored.aud).toBe(original.aud);
    expect(restored.userMetadata).toEqual(original.userMetadata);
    expect(restored.createdAt.toISOString()).toBe(original.createdAt.toISOString());
    expect(restored.email).toBe(original.email);
    expect(restored.phone).toBe(original.phone);
    expect(restored.role).toBe(original.role);
    expect(restored.updatedAt?.toISOString()).toBe(original.updatedAt?.toISOString());
    expect(restored.confirmedAt?.toISOString()).toBe(original.confirmedAt?.toISOString());
    expect(restored.emailConfirmedAt?.toISOString()).toBe(original.emailConfirmedAt?.toISOString());
    expect(restored.phoneConfirmedAt?.toISOString()).toBe(original.phoneConfirmedAt?.toISOString());
    expect(restored.lastSignInAt?.toISOString()).toBe(original.lastSignInAt?.toISOString());
    expect(restored.isAnonymous).toBe(original.isAnonymous);
    expect(restored.isSsoUser).toBe(original.isSsoUser);
    expect(restored.identities).toEqual([...original.identities]);
    expect(restored.newEmail).toBe(original.newEmail);
  });

  it("roundtrip preserves null values", () => {
    const original = new AuthUser(minimalShape);
    const api = authUserToApi(original);
    const restored = authUserFromApi(api);

    expect(restored.email).toBeNull();
    expect(restored.updatedAt).toBeNull();
    expect(restored.confirmedAt).toBeNull();
    expect(restored.identities).toEqual([]);
    expect(restored.newEmail).toBeNull();
  });
});
