import { z } from "zod";
import { AuthUser, authUserIdentitySchema, authUserSchema, type AuthUserShape } from "@shared/domain/auth_user/auth_user";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { TO_JSON } from "@shared/types/to_json";

export type AuthUserApi = TO_JSON<AuthUserShape>;

export const authUserIdentityApiSchema = authUserIdentitySchema satisfies z.ZodType<AuthUserApi["identities"][number]>;

export const authUserApiSchema = z.object({
  id: z.string(),
  aud: z.string(),
  userMetadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.string().nullable(),
  updatedAt: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  emailConfirmedAt: z.string().nullable(),
  phoneConfirmedAt: z.string().nullable(),
  lastSignInAt: z.string().nullable(),
  isAnonymous: z.boolean().nullable(),
  isSsoUser: z.boolean().nullable(),
  identities: z.array(authUserIdentityApiSchema),
  newEmail: z.string().nullable(),
}) satisfies z.ZodType<AuthUserApi>;

export function authUserToApi(authUser: AuthUser): AuthUserApi {
  validateWithSchemaOrThrow(authUser, authUserSchema, "Invalid auth user");
  const result: AuthUserApi = {
    id: authUser.id,
    aud: authUser.aud,
    userMetadata: authUser.userMetadata,
    createdAt: authUser.createdAt.toISOString(),
    email: authUser.email,
    phone: authUser.phone,
    role: authUser.role,
    updatedAt: authUser.updatedAt?.toISOString() ?? null,
    confirmedAt: authUser.confirmedAt?.toISOString() ?? null,
    emailConfirmedAt: authUser.emailConfirmedAt?.toISOString() ?? null,
    phoneConfirmedAt: authUser.phoneConfirmedAt?.toISOString() ?? null,
    lastSignInAt: authUser.lastSignInAt?.toISOString() ?? null,
    isAnonymous: authUser.isAnonymous,
    isSsoUser: authUser.isSsoUser,
    identities: authUser.identities.map((identity) => ({ provider: identity.provider })),
    newEmail: authUser.newEmail,
  };
  return result;
}

export function authUserFromApi(data: unknown): AuthUser {
  validateWithSchemaOrThrow(data, authUserApiSchema, "Invalid auth user");
  const api = data as AuthUserApi;
  return new AuthUser({
    id: api.id,
    aud: api.aud,
    userMetadata: api.userMetadata,
    createdAt: new Date(api.createdAt),
    email: api.email,
    phone: api.phone,
    role: api.role,
    updatedAt: api.updatedAt ? new Date(api.updatedAt) : null,
    confirmedAt: api.confirmedAt ? new Date(api.confirmedAt) : null,
    emailConfirmedAt: api.emailConfirmedAt ? new Date(api.emailConfirmedAt) : null,
    phoneConfirmedAt: api.phoneConfirmedAt ? new Date(api.phoneConfirmedAt) : null,
    lastSignInAt: api.lastSignInAt ? new Date(api.lastSignInAt) : null,
    isAnonymous: api.isAnonymous,
    isSsoUser: api.isSsoUser,
    identities: api.identities,
    newEmail: api.newEmail,
  });
}
