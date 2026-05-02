import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Tables } from "@shared/supabase/types";

const profileRowSchema = z.object({
  id: z.string(),
  full_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
  email: z.string().nullable(),
  needs_password: z.boolean().nullable(),
  last_activity_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
}) satisfies z.ZodType<Tables<"profiles">>;

export interface ProfileShape {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  email: string | null;
  needsPassword: boolean | null;
  lastActivityAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const profileShapeSchema = z.object({
  id: z.string(),
  fullName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  email: z.string().nullable(),
  needsPassword: z.boolean().nullable(),
  lastActivityAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
}) satisfies z.ZodType<ProfileShape>;

export class Profile implements ProfileShape {
  readonly id: string;
  readonly fullName: string | null;
  readonly avatarUrl: string | null;
  readonly email: string | null;
  readonly needsPassword: boolean | null;
  readonly lastActivityAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  constructor(data: ProfileShape) {
    validateWithSchemaOrThrow(data, profileShapeSchema, "Invalid Profile");
    this.id = data.id;
    this.fullName = data.fullName;
    this.avatarUrl = data.avatarUrl;
    this.email = data.email;
    this.needsPassword = data.needsPassword;
    this.lastActivityAt = data.lastActivityAt;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    Object.freeze(this);
  }
}

export const profileFormDataSchema = z.instanceof(Profile);

export function profileFromDatabase(row: Tables<"profiles">): Profile {
  validateWithSchemaOrThrow(row, profileRowSchema, "Invalid profile row");
  return new Profile({
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    email: row.email,
    needsPassword: row.needs_password,
    lastActivityAt: row.last_activity_at ? new Date(row.last_activity_at) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}
