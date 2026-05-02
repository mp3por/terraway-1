import { z } from "zod";
import { Profile, profileFormDataSchema, type ProfileShape } from "@shared/domain/profile/profile";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { TO_JSON } from "@shared/types/to_json";

export type ProfileApi = TO_JSON<ProfileShape>;

export const profileApiSchema = z.object({
  id: z.string(),
  fullName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  email: z.string().nullable(),
  needsPassword: z.boolean().nullable(),
  lastActivityAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<ProfileApi>;

export function profileToApi(profile: Profile): ProfileApi {
  validateWithSchemaOrThrow(profile, profileFormDataSchema, "Invalid profile");
  return {
    id: profile.id,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl,
    email: profile.email,
    needsPassword: profile.needsPassword,
    lastActivityAt: profile.lastActivityAt?.toISOString() ?? null,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export function profileFromApi(data: unknown): Profile {
  validateWithSchemaOrThrow(data, profileApiSchema, "Invalid profile");
  const api = data as ProfileApi;
  return new Profile({
    id: api.id,
    fullName: api.fullName,
    avatarUrl: api.avatarUrl,
    email: api.email,
    needsPassword: api.needsPassword,
    lastActivityAt: api.lastActivityAt ? new Date(api.lastActivityAt) : null,
    createdAt: new Date(api.createdAt),
    updatedAt: new Date(api.updatedAt),
  });
}
