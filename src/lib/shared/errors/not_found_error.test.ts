/// <reference types="vitest/globals" />
/**
 * NotFoundError Tests
 *
 * Tests that NotFoundError correctly extends Error, sets the name property,
 * and stores the message.
 */
import { NotFoundError } from "./not_found_error";

describe("NotFoundError", () => {
  it("is an instance of Error", () => {
    const error = new NotFoundError("Profile not found");
    expect(error).toBeInstanceOf(Error);
  });

  it("sets name to 'NotFoundError'", () => {
    const error = new NotFoundError("Profile not found");
    expect(error.name).toBe("NotFoundError");
  });

  it("sets message correctly", () => {
    const error = new NotFoundError("Profile not found");
    expect(error.message).toBe("Profile not found");
  });
});
