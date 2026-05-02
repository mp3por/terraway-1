import { z } from "zod";
import { profileShapeSchema } from "@shared/domain/profile/profile";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { ProfileShape } from "@shared/domain/profile/profile";
import type { TablesUpdate } from "@shared/supabase/types";

export type ProfileWriteShape = Omit<ProfileShape, "id"> & { id?: string | undefined };

const profileWriteShapeSchema = profileShapeSchema.partial({
  id: true,
}) satisfies z.ZodType<ProfileWriteShape>;

export class ProfileWrite implements ProfileWriteShape {
  readonly id?: string | undefined;
  readonly fullName: string | null;
  readonly avatarUrl: string | null;
  readonly email: string | null;
  readonly needsPassword: boolean | null;
  readonly lastActivityAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(data: ProfileWriteShape) {
    validateWithSchemaOrThrow(data, profileWriteShapeSchema, "Invalid ProfileWrite");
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

export const profileWriteSchema = z.instanceof(ProfileWrite);

export function profileWriteToDatabase(profileWrite: ProfileWrite): TablesUpdate<"profiles"> {
  validateWithSchemaOrThrow(profileWrite, profileWriteSchema, "Invalid ProfileWrite");
  return {
    full_name: profileWrite.fullName,
    avatar_url: profileWrite.avatarUrl,
    email: profileWrite.email,
    needs_password: profileWrite.needsPassword,
    last_activity_at: profileWrite.lastActivityAt?.toISOString() ?? null,
    created_at: profileWrite.createdAt.toISOString(),
    updated_at: profileWrite.updatedAt.toISOString(),
  };
}
