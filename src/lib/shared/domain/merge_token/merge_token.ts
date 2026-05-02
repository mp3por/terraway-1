import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Tables } from "@shared/supabase/types";

const mergeTokenRowSchema = z.object({
  id: z.string(),
  token: z.string(),
  anonymous_user_id: z.string(),
  created_at: z.string(),
  expires_at: z.string(),
}) satisfies z.ZodType<Tables<"merge_tokens">>;

export interface MergeTokenShape {
  id: string;
  token: string;
  anonymousUserId: string;
  createdAt: Date;
  expiresAt: Date;
}

export const mergeTokenShapeSchema = z.object({
  id: z.string(),
  token: z.string().min(1),
  anonymousUserId: z.string(),
  createdAt: z.date(),
  expiresAt: z.date(),
}) satisfies z.ZodType<MergeTokenShape>;

export class MergeToken implements MergeTokenShape {
  readonly id: string;
  readonly token: string;
  readonly anonymousUserId: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  constructor(data: MergeTokenShape) {
    validateWithSchemaOrThrow(data, mergeTokenShapeSchema, "Invalid MergeToken");
    this.id = data.id;
    this.token = data.token;
    this.anonymousUserId = data.anonymousUserId;
    this.createdAt = data.createdAt;
    this.expiresAt = data.expiresAt;
    Object.freeze(this);
  }
}

export const mergeTokenSchema = z.instanceof(MergeToken);

export function mergeTokenFromDatabase(row: Tables<"merge_tokens">): MergeToken {
  validateWithSchemaOrThrow(row, mergeTokenRowSchema, "Invalid merge token row");
  return new MergeToken({
    id: row.id,
    token: row.token,
    anonymousUserId: row.anonymous_user_id,
    createdAt: new Date(row.created_at),
    expiresAt: new Date(row.expires_at),
  });
}
