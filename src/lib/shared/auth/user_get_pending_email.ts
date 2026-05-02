import { z } from "zod";
import { authUserSchema, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

interface UserGetPendingEmailParameters {
  user: AuthUser;
}

const userGetPendingEmailParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserGetPendingEmailParameters>;

export function userGetPendingEmail(parameters: UserGetPendingEmailParameters): string | null {
  validateWithSchemaOrThrow(parameters, userGetPendingEmailParametersSchema, "Invalid parameters");
  const { user } = parameters;

  // Supabase has used different field names across versions / responses.
  const candidates = [user.newEmail, user.userMetadata?.["new_email"], user.userMetadata?.["email_change"], user.userMetadata?.["email_change_to"]];

  for (const c of candidates) {
    if (typeof c === "string" && c.trim().length > 0) return c.trim();
  }

  return null;
}
