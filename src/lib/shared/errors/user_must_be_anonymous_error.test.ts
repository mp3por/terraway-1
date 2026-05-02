/// <reference types="vitest/globals" />
/**
 * UserMustBeAnonymousError Tests
 *
 * Tests that UserMustBeAnonymousError correctly extends Error,
 * sets the name property, uses a default message, and accepts a custom message.
 */
import { UserMustBeAnonymousError } from "./user_must_be_anonymous_error";

describe("UserMustBeAnonymousError", () => {
  it("is an instance of Error", () => {
    const error = new UserMustBeAnonymousError();
    expect(error).toBeInstanceOf(Error);
  });

  it("sets name to 'UserMustBeAnonymousError'", () => {
    const error = new UserMustBeAnonymousError();
    expect(error.name).toBe("UserMustBeAnonymousError");
  });

  it("uses default message when none provided", () => {
    const error = new UserMustBeAnonymousError();
    expect(error.message).toBe("User must be anonymous");
  });

  it("uses custom message when provided", () => {
    const error = new UserMustBeAnonymousError("Custom message");
    expect(error.message).toBe("Custom message");
  });
});
