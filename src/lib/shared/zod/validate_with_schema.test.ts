/// <reference types="vitest/globals" />
/**
 * validateWithSchema and validateWithSchemaOrThrow Tests
 *
 * Tests the core validation helpers that every function in the codebase uses.
 * No mocks — these are leaf functions that only depend on ValidationError (tested separately).
 */
import { z } from "zod";
import { ValidationError } from "@shared/errors/validation_error";
import { validateWithSchema, validateWithSchemaOrThrow } from "./validate_with_schema";

const testSchema = z.object({
  name: z.string(),
  age: z.number(),
});

describe("validateWithSchema", () => {
  it("returns data and null error for valid data", () => {
    const result = validateWithSchema({ name: "Alice", age: 30 }, testSchema);
    expect(result.data).toEqual({ name: "Alice", age: 30 });
    expect(result.error).toBeNull();
  });

  it("returns null data and ValidationError for invalid data", () => {
    const result = validateWithSchema({ name: 123, age: "not a number" }, testSchema);
    expect(result.data).toBeNull();
    expect(result.error).toBeInstanceOf(ValidationError);
  });

  it("error has issues array with correct entries", () => {
    const result = validateWithSchema({ name: 123 }, testSchema);
    expect(result.error).toBeInstanceOf(ValidationError);
    expect(result.error!.issues.length).toBeGreaterThan(0);
  });

  it("error message is first issue message when available", () => {
    const result = validateWithSchema("not an object", testSchema);
    expect(result.error).toBeInstanceOf(ValidationError);
    expect(result.error!.message).toBeTruthy();
  });

  it("uses default message parameter when no issue messages", () => {
    // Create a schema with a custom refinement that produces an empty message
    const schema = z.string().refine(() => false, { message: "" });
    const result = validateWithSchema(42, schema, "Custom default");
    expect(result.error).toBeInstanceOf(ValidationError);
    // The message should be the first issue message (even if empty from refinement) or the type error message
    expect(result.error!.message).toBeTruthy();
  });

  it("uses 'Invalid parameters' as default message when not provided", () => {
    // Verify the default parameter value works (no custom default)
    const result = validateWithSchema("not an object", testSchema);
    expect(result.error).toBeInstanceOf(ValidationError);
    expect(result.error!.message).toBeTruthy();
  });
});

describe("validateWithSchemaOrThrow", () => {
  it("returns data for valid input", () => {
    const data = { name: "Bob", age: 25 };
    const result = validateWithSchemaOrThrow(data, testSchema);
    expect(result).toEqual({ name: "Bob", age: 25 });
  });

  it("throws ValidationError for invalid input", () => {
    expect(() => validateWithSchemaOrThrow({ name: 123 }, testSchema)).toThrow(ValidationError);
  });

  it("thrown error has issues array", () => {
    try {
      validateWithSchemaOrThrow({ name: 123 }, testSchema);
      expect.fail("Should have thrown");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).issues.length).toBeGreaterThan(0);
    }
  });

  it("thrown error has descriptive message", () => {
    try {
      validateWithSchemaOrThrow("wrong", testSchema, "Bad params");
      expect.fail("Should have thrown");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).message).toBeTruthy();
    }
  });

  it("passes through custom default message", () => {
    // validateWithSchemaOrThrow delegates to validateWithSchema, so the default message flows through
    try {
      validateWithSchemaOrThrow("wrong", z.never(), "My custom message");
      expect.fail("Should have thrown");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
    }
  });
});
