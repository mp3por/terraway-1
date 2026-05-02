import z from "zod";
import { authUserSchema, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { userGetPendingEmail } from "./user_get_pending_email";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

/**
 * Determines if a user needs email verification.
 *
 * A user needs email verification if:
 * - They have no confirmed email AND
 * - They have a pending email (email change in progress)
 *
 * @param user - The auth user object
 * @returns true if the user needs email verification, false otherwise
 */

interface UserNeedsEmailVerificationParameters {
  user: AuthUser;
}

const userNeedsEmailVerificationParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserNeedsEmailVerificationParameters>;

export function userNeedsEmailVerification(parameters: UserNeedsEmailVerificationParameters): boolean {
  validateWithSchemaOrThrow(parameters, userNeedsEmailVerificationParametersSchema, "Invalid parameters");
  const { user } = parameters;
  if (user.emailConfirmedAt) return false;

  const pendingEmail = userGetPendingEmail({ user });
  if (!pendingEmail) return false;
  return true;
}
