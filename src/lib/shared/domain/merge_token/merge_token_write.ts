import { z } from "zod";
import { mergeTokenShapeSchema } from "@shared/domain/merge_token/merge_token";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { MergeTokenShape } from "@shared/domain/merge_token/merge_token";
import type { TablesInsert } from "@shared/supabase/types";

export type MergeTokenWriteShape = Omit<MergeTokenShape, "id"> & { id?: string | undefined };

const mergeTokenWriteShapeSchema = mergeTokenShapeSchema.partial({
  id: true,
}) satisfies z.ZodType<MergeTokenWriteShape>;

export class MergeTokenWrite implements MergeTokenWriteShape {
  readonly id?: string | undefined;
  readonly token: string;
  readonly anonymousUserId: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;

  constructor(data: MergeTokenWriteShape) {
    validateWithSchemaOrThrow(data, mergeTokenWriteShapeSchema, "Invalid MergeTokenWrite");
    this.id = data.id;
    this.token = data.token;
    this.anonymousUserId = data.anonymousUserId;
    this.createdAt = data.createdAt;
    this.expiresAt = data.expiresAt;
    Object.freeze(this);
  }
}

export const mergeTokenWriteSchema = z.instanceof(MergeTokenWrite);

export function mergeTokenWriteToDatabaseCreate(mergeToken: MergeTokenWrite): TablesInsert<"merge_tokens"> {
  validateWithSchemaOrThrow(mergeToken, mergeTokenWriteSchema, "Invalid MergeTokenWrite");
  return {
    token: mergeToken.token,
    anonymous_user_id: mergeToken.anonymousUserId,
    created_at: mergeToken.createdAt.toISOString(),
    expires_at: mergeToken.expiresAt.toISOString(),
  };
}
