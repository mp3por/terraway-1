/// <reference types="vitest/globals" />
/**
 * profileFormDataSchema Tests
 *
 * Tests the shared profile form validation schema.
 * Verifies: valid data passes, minimum length enforced, missing field fails
 */
import { profileFormDataSchema } from "./profile_form_data_schema";

describe("profileFormDataSchema", () => {
  it("passes with valid fullName", () => {
    const result = profileFormDataSchema.safeParse({ fullName: "Test User" });
    expect(result.success).toBe(true);
  });

  it("passes with single character fullName", () => {
    const result = profileFormDataSchema.safeParse({ fullName: "A" });
    expect(result.success).toBe(true);
  });

  it("fails when fullName is empty", () => {
    const result = profileFormDataSchema.safeParse({ fullName: "" });
    expect(result.success).toBe(false);
  });

  it("fails when fullName is missing", () => {
    const result = profileFormDataSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
