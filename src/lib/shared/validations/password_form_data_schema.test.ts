/// <reference types="vitest/globals" />
/**
 * passwordFormDataSchema Tests
 *
 * Tests the shared password form validation schema.
 * Verifies: valid data passes, minimum length enforced, missing field fails
 */
import { passwordFormDataSchema } from "./password_form_data_schema";

describe("passwordFormDataSchema", () => {
  it("passes with valid password (8+ chars)", () => {
    const result = passwordFormDataSchema.safeParse({ password: "securepassword" });
    expect(result.success).toBe(true);
  });

  it("passes with exactly 8 characters", () => {
    const result = passwordFormDataSchema.safeParse({ password: "12345678" });
    expect(result.success).toBe(true);
  });

  it("fails when password is shorter than 8 characters", () => {
    const result = passwordFormDataSchema.safeParse({ password: "short" });
    expect(result.success).toBe(false);
  });

  it("fails when password is empty", () => {
    const result = passwordFormDataSchema.safeParse({ password: "" });
    expect(result.success).toBe(false);
  });

  it("fails when password is missing", () => {
    const result = passwordFormDataSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
