import { z } from "zod";
import { authUserSchema, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

interface UserHasEmailProviderParameters {
  user: AuthUser;
}

const userHasEmailProviderParametersSchema = z.object({
  user: authUserSchema,
}) satisfies z.ZodType<UserHasEmailProviderParameters>;

export function userHasEmailProvider(parameters: UserHasEmailProviderParameters): boolean {
  validateWithSchemaOrThrow(parameters, userHasEmailProviderParametersSchema, "Invalid parameters");
  const { user } = parameters;
  const emailProvider = user.identities?.find((i) => i.provider === "email");
  return !!emailProvider;
}
