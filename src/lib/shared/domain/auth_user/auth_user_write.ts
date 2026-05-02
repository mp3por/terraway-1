import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AdminUserAttributes, UserAttributes } from "@supabase/supabase-js";

export interface AuthUserWriteShape {
  email?: string | undefined;
  phone?: string | undefined;
  password?: string | undefined;
  nonce?: string | undefined;
  data?: object | undefined;
}

const authUserWriteShapeSchema = z.object({
  email: z.string().optional(),
  phone: z.string().optional(),
  password: z.string().optional(),
  nonce: z.string().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
}) satisfies z.ZodType<AuthUserWriteShape>;

export class AuthUserWrite implements AuthUserWriteShape {
  readonly email?: string | undefined;
  readonly phone?: string | undefined;
  readonly password?: string | undefined;
  readonly nonce?: string | undefined;
  readonly data?: object | undefined;

  constructor(data: AuthUserWriteShape) {
    validateWithSchemaOrThrow(data, authUserWriteShapeSchema, "Invalid AuthUserWrite");
    this.email = data.email;
    this.phone = data.phone;
    this.password = data.password;
    this.nonce = data.nonce;
    this.data = data.data;
    Object.freeze(this);
  }
}

export const authUserWriteSchema = z.instanceof(AuthUserWrite);

export function authUserWriteToUserAttributes(authUserWrite: AuthUserWrite): UserAttributes {
  validateWithSchemaOrThrow(authUserWrite, authUserWriteSchema, "Invalid AuthUserWrite");
  const result: UserAttributes = {};
  if (authUserWrite.email !== undefined) result.email = authUserWrite.email;
  if (authUserWrite.phone !== undefined) result.phone = authUserWrite.phone;
  if (authUserWrite.password !== undefined) result.password = authUserWrite.password;
  if (authUserWrite.nonce !== undefined) result.nonce = authUserWrite.nonce;
  if (authUserWrite.data !== undefined) result.data = authUserWrite.data;
  return result;
}

export function authUserWriteToAdminUserAttributes(authUserWrite: AuthUserWrite): AdminUserAttributes {
  validateWithSchemaOrThrow(authUserWrite, authUserWriteSchema, "Invalid AuthUserWrite");
  const result: AdminUserAttributes = {};
  if (authUserWrite.email !== undefined) result.email = authUserWrite.email;
  if (authUserWrite.phone !== undefined) result.phone = authUserWrite.phone;
  if (authUserWrite.password !== undefined) result.password = authUserWrite.password;
  if (authUserWrite.nonce !== undefined) result.nonce = authUserWrite.nonce;
  if (authUserWrite.data !== undefined) result.user_metadata = authUserWrite.data;
  return result;
}
