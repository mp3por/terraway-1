import { z } from "zod";
import { authUserSchema, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { profileFormDataSchema, type Profile } from "@shared/domain/profile/profile";
import { userHasEmailProvider } from "./user_has_email_provider";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

interface UserMustSetPasswordParameters {
  profile: Profile;
  user: AuthUser;
}

const userMustSetPasswordParametersSchema = z.object({
  profile: profileFormDataSchema,
  user: authUserSchema,
}) satisfies z.ZodType<UserMustSetPasswordParameters>;

export function userMustSetPassword(parameters: UserMustSetPasswordParameters): boolean {
  validateWithSchemaOrThrow(parameters, userMustSetPasswordParametersSchema, "Invalid parameters");
  const { profile, user } = parameters;
  // Check if user has email provider identity (logged in with email/password)
  const hasEmailProvider = userHasEmailProvider({ user });
  if (!hasEmailProvider || !user.emailConfirmedAt) return false;

  // Check if profile needs password
  if (profile.needsPassword) return true;
  return false;
}
