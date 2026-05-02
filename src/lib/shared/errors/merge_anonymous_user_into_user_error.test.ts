/// <reference types="vitest/globals" />
/**
 * MergeAnonymousUserIntoUserError Tests
 *
 * Tests that MergeAnonymousUserIntoUserError correctly extends Error,
 * sets the name property, and stores the message.
 */
import { MergeAnonymousUserIntoUserError } from "./merge_anonymous_user_into_user_error";

describe("MergeAnonymousUserIntoUserError", () => {
  it("is an instance of Error", () => {
    const error = new MergeAnonymousUserIntoUserError("Expired merge token");
    expect(error).toBeInstanceOf(Error);
  });

  it("sets name to 'MergeAnonymousUserIntoUserError'", () => {
    const error = new MergeAnonymousUserIntoUserError("Expired merge token");
    expect(error.name).toBe("MergeAnonymousUserIntoUserError");
  });

  it("sets message correctly", () => {
    const error = new MergeAnonymousUserIntoUserError("Expired merge token");
    expect(error.message).toBe("Expired merge token");
  });
});
