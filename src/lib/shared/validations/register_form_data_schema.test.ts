/// <reference types="vitest/globals" />
/**
 * registerFormDataSchema Tests
 *
 * Tests the shared registration form validation schema.
 * Verifies: valid data passes, missing fields fail, email validation
 */
import { registerFormDataSchema } from "./register_form_data_schema";

describe("registerFormDataSchema", () => {
  it("passes with valid data", () => {
    const result = registerFormDataSchema.safeParse({ email: "user@example.com", fullName: "Test User" });
    expect(result.success).toBe(true);
  });

  it("fails when email is missing", () => {
    const result = registerFormDataSchema.safeParse({ fullName: "Test User" });
    expect(result.success).toBe(false);
  });

  it("fails when email is invalid", () => {
    const result = registerFormDataSchema.safeParse({ email: "not-email", fullName: "Test User" });
    expect(result.success).toBe(false);
  });

  it("fails when fullName is empty", () => {
    const result = registerFormDataSchema.safeParse({ email: "user@example.com", fullName: "" });
    expect(result.success).toBe(false);
  });

  it("fails when fullName is missing", () => {
    const result = registerFormDataSchema.safeParse({ email: "user@example.com" });
    expect(result.success).toBe(false);
  });
});
