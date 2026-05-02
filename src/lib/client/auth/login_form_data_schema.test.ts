/// <reference types="vitest/globals" />
/**
 * loginFormDataSchema Tests
 *
 * Tests the client-side login form validation schema.
 * Verifies: valid data passes, email format validated, password required
 */
import { loginFormDataSchema } from "./login_form_data_schema";

describe("loginFormDataSchema", () => {
  it("passes with valid email and password", () => {
    const result = loginFormDataSchema.safeParse({ email: "user@example.com", password: "pass" });
    expect(result.success).toBe(true);
  });

  it("fails when email is invalid", () => {
    const result = loginFormDataSchema.safeParse({ email: "not-email", password: "pass" });
    expect(result.success).toBe(false);
  });

  it("fails when email is missing", () => {
    const result = loginFormDataSchema.safeParse({ password: "pass" });
    expect(result.success).toBe(false);
  });

  it("fails when password is empty", () => {
    const result = loginFormDataSchema.safeParse({ email: "user@example.com", password: "" });
    expect(result.success).toBe(false);
  });

  it("fails when password is missing", () => {
    const result = loginFormDataSchema.safeParse({ email: "user@example.com" });
    expect(result.success).toBe(false);
  });
});
