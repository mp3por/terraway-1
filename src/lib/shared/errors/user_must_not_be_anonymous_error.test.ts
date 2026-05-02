/// <reference types="vitest/globals" />
/**
 * UserMustNotBeAnonymousError Tests
 *
 * Tests that UserMustNotBeAnonymousError correctly extends Error,
 * sets the name property, uses a default message, and accepts a custom message.
 */
import { UserMustNotBeAnonymousError } from "./user_must_not_be_anonymous_error";

describe("UserMustNotBeAnonymousError", () => {
  it("is an instance of Error", () => {
    const error = new UserMustNotBeAnonymousError();
    expect(error).toBeInstanceOf(Error);
  });

  it("sets name to 'UserMustNotBeAnonymousError'", () => {
    const error = new UserMustNotBeAnonymousError();
    expect(error.name).toBe("UserMustNotBeAnonymousError");
  });

  it("uses default message when none provided", () => {
    const error = new UserMustNotBeAnonymousError();
    expect(error.message).toBe("User must not be anonymous");
  });

  it("uses custom message when provided", () => {
    const error = new UserMustNotBeAnonymousError("Custom message");
    expect(error.message).toBe("Custom message");
  });
});
