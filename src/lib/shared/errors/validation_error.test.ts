/// <reference types="vitest/globals" />
/**
 * ValidationError Tests
 *
 * Tests that ValidationError correctly extends Error, sets the name property,
 * stores the message, and exposes the ZodIssue[] issues array.
 */
import { ValidationError } from "./validation_error";
import type { ZodIssue } from "zod";

describe("ValidationError", () => {
  const issues = [{ code: "invalid_type", expected: "string", path: ["email"], message: "Expected string" }] as ZodIssue[];

  it("is an instance of Error", () => {
    const error = new ValidationError("Validation failed", issues);
    expect(error).toBeInstanceOf(Error);
  });

  it("sets name to 'ValidationError'", () => {
    const error = new ValidationError("Validation failed", issues);
    expect(error.name).toBe("ValidationError");
  });

  it("sets message correctly", () => {
    const error = new ValidationError("Validation failed", issues);
    expect(error.message).toBe("Validation failed");
  });

  it("stores issues array", () => {
    const error = new ValidationError("Validation failed", issues);
    expect(error.issues).toBe(issues);
    expect(error.issues).toHaveLength(1);
    expect(error.issues[0]?.message).toBe("Expected string");
  });

  it("stores empty issues array", () => {
    const error = new ValidationError("No issues", []);
    expect(error.issues).toEqual([]);
  });
});
