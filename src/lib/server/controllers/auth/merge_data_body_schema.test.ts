/// <reference types="vitest/globals" />
/**
 * mergeDataBodySchema Tests
 *
 * Tests the merge data request body validation schema.
 * Verifies: valid token passes, empty/missing token fails
 */
import { mergeDataBodySchema } from "./merge_data_body_schema";

describe("mergeDataBodySchema", () => {
  it("passes with valid token", () => {
    const result = mergeDataBodySchema.safeParse({ token: "abc123" });
    expect(result.success).toBe(true);
  });

  it("fails when token is empty", () => {
    const result = mergeDataBodySchema.safeParse({ token: "" });
    expect(result.success).toBe(false);
  });

  it("fails when token is missing", () => {
    const result = mergeDataBodySchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("fails when token is not a string", () => {
    const result = mergeDataBodySchema.safeParse({ token: 123 });
    expect(result.success).toBe(false);
  });
});
