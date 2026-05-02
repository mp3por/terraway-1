/// <reference types="vitest/globals" />
/**
 * AuthUserWrite Model Tests
 *
 * Tests the AuthUserWrite class (immutable write model with optional fields)
 * and both mapper functions. Verifies:
 * - Valid shape → frozen instance with correct properties
 * - All fields optional — empty object is valid
 * - Only set fields appear in mapper output
 * - authUserWriteToUserAttributes maps data → data
 * - authUserWriteToAdminUserAttributes maps data → user_metadata
 * - Invalid input throws ValidationError
 * - authUserWriteSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { AuthUserWrite, authUserWriteSchema, authUserWriteToUserAttributes, authUserWriteToAdminUserAttributes } from "./auth_user_write";

const fullWriteShape = {
  email: "test@example.com",
  phone: "+1234567890",
  password: "secret123",
  nonce: "nonce-abc",
  data: { displayName: "Test User" },
};

describe("AuthUserWrite", () => {
  it("constructs a valid instance with all fields", () => {
    const w = new AuthUserWrite(fullWriteShape);
    expect(w.email).toBe("test@example.com");
    expect(w.phone).toBe("+1234567890");
    expect(w.password).toBe("secret123");
    expect(w.nonce).toBe("nonce-abc");
    expect(w.data).toEqual({ displayName: "Test User" });
  });

  it("constructs a valid instance with no fields (all optional)", () => {
    const w = new AuthUserWrite({});
    expect(w.email).toBeUndefined();
    expect(w.phone).toBeUndefined();
    expect(w.password).toBeUndefined();
    expect(w.nonce).toBeUndefined();
    expect(w.data).toBeUndefined();
  });

  it("constructs with only email", () => {
    const w = new AuthUserWrite({ email: "a@b.com" });
    expect(w.email).toBe("a@b.com");
    expect(w.password).toBeUndefined();
  });

  it("freezes the instance", () => {
    const w = new AuthUserWrite(fullWriteShape);
    expect(Object.isFrozen(w)).toBe(true);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new AuthUserWrite({ email: 123 } as never)).toThrow(ValidationError);
  });
});

describe("authUserWriteSchema", () => {
  it("validates a real AuthUserWrite instance", () => {
    const w = new AuthUserWrite(fullWriteShape);
    const result = authUserWriteSchema.safeParse(w);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object", () => {
    const result = authUserWriteSchema.safeParse(fullWriteShape);
    expect(result.success).toBe(false);
  });
});

describe("authUserWriteToUserAttributes", () => {
  it("maps all set fields to UserAttributes", () => {
    const w = new AuthUserWrite(fullWriteShape);
    const attrs = authUserWriteToUserAttributes(w);
    expect(attrs.email).toBe("test@example.com");
    expect(attrs.phone).toBe("+1234567890");
    expect(attrs.password).toBe("secret123");
    expect(attrs.nonce).toBe("nonce-abc");
    expect(attrs.data).toEqual({ displayName: "Test User" });
  });

  it("only includes defined fields in output", () => {
    const w = new AuthUserWrite({ email: "a@b.com" });
    const attrs = authUserWriteToUserAttributes(w);
    expect(attrs.email).toBe("a@b.com");
    expect(attrs).not.toHaveProperty("phone");
    expect(attrs).not.toHaveProperty("password");
    expect(attrs).not.toHaveProperty("nonce");
    expect(attrs).not.toHaveProperty("data");
  });

  it("returns empty object for empty write model", () => {
    const w = new AuthUserWrite({});
    const attrs = authUserWriteToUserAttributes(w);
    expect(attrs).toEqual({});
  });
});

describe("authUserWriteToAdminUserAttributes", () => {
  it("maps data to user_metadata instead of data", () => {
    const w = new AuthUserWrite(fullWriteShape);
    const attrs = authUserWriteToAdminUserAttributes(w);
    expect(attrs.email).toBe("test@example.com");
    expect(attrs.phone).toBe("+1234567890");
    expect(attrs.password).toBe("secret123");
    expect(attrs.nonce).toBe("nonce-abc");
    expect(attrs.user_metadata).toEqual({ displayName: "Test User" });
    expect(attrs).not.toHaveProperty("data");
  });

  it("only includes defined fields in output", () => {
    const w = new AuthUserWrite({ password: "newpass" });
    const attrs = authUserWriteToAdminUserAttributes(w);
    expect(attrs.password).toBe("newpass");
    expect(attrs).not.toHaveProperty("email");
    expect(attrs).not.toHaveProperty("phone");
    expect(attrs).not.toHaveProperty("nonce");
    expect(attrs).not.toHaveProperty("user_metadata");
  });

  it("returns empty object for empty write model", () => {
    const w = new AuthUserWrite({});
    const attrs = authUserWriteToAdminUserAttributes(w);
    expect(attrs).toEqual({});
  });
});
