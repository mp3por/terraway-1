import { z } from "zod";
import { authUserSchema, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { UserMustBeAnonymousError } from "@shared/errors/user_must_be_anonymous_error";
import { UserMustNotBeAnonymousError } from "@shared/errors/user_must_not_be_anonymous_error";
import { userGetPendingEmail } from "./user_get_pending_email";
import { userHasEmailProvider } from "./user_has_email_provider";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

/**
 * Determines if a user is truly anonymous.
 *
 * A user is anonymous if:
 * - They have isAnonymous = true AND
 * - They have no email provider identity AND
 * - They have no pending email verification AND
 * - They have no confirmed email
 *
 * Note: All users start as anonymous, but this function identifies
 * users who are STILL anonymous (haven't logged in with credentials).
 *
 * @param user - The auth user object
 * @returns true if the user is truly anonymous, false otherwise
 */

interface UserIsAnonymousParameters {
  user: AuthUser;
}

const userIsAnonymousParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserIsAnonymousParameters>;

export function userIsAnonymous(parameters: UserIsAnonymousParameters): boolean {
  validateWithSchemaOrThrow(parameters, userIsAnonymousParametersSchema, "Invalid parameters");
  const { user } = parameters;
  if (!user.isAnonymous) return false;

  // Check if user has email provider identity (logged in with email/password)
  const hasEmailProvider = userHasEmailProvider({ user });
  if (hasEmailProvider) return false;

  // Check if user has pending email verification
  const pendingEmail = userGetPendingEmail({ user });
  if (pendingEmail) return false;

  // Check if user has confirmed email
  if (user.emailConfirmedAt) return false;

  return true;
}

/**
 * Asserts the user is not anonymous. Throws when user is anonymous.
 * Use when a non-anonymous (identified) user is required.
 */

interface UserIsNotAnonymousOrThrowParameters {
  user: AuthUser;
}

const userIsNotAnonymousOrThrowParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserIsNotAnonymousOrThrowParameters>;

export function userIsNotAnonymousOrThrow(parameters: UserIsNotAnonymousOrThrowParameters): void {
  validateWithSchemaOrThrow(parameters, userIsNotAnonymousOrThrowParametersSchema, "Invalid parameters");
  const { user } = parameters;
  if (userIsAnonymous({ user })) {
    throw new UserMustNotBeAnonymousError();
  }
}

/**
 * Asserts the user is anonymous. Throws when user is not anonymous.
 * Use when an anonymous user is required (e.g. merge-token creation).
 */

interface UserIsAnonymousOrThrowParameters {
  user: AuthUser;
}

const userIsAnonymousOrThrowParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserIsAnonymousOrThrowParameters>;

export function userIsAnonymousOrThrow(parameters: UserIsAnonymousOrThrowParameters): void {
  validateWithSchemaOrThrow(parameters, userIsAnonymousOrThrowParametersSchema, "Invalid parameters");
  const { user } = parameters;
  if (!userIsAnonymous({ user })) {
    throw new UserMustBeAnonymousError();
  }
}
