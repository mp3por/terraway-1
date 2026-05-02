import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { User } from "@supabase/supabase-js";

const authUserIdentityRowSchema = z.object({
  provider: z.string(),
});

const authUserRowSchema = z.object({
  id: z.string(),
  aud: z.string(),
  app_metadata: z.record(z.string(), z.unknown()),
  user_metadata: z.record(z.string(), z.unknown()),
  created_at: z.string(),
  confirmation_sent_at: z.string().optional(),
  recovery_sent_at: z.string().optional(),
  email_change_sent_at: z.string().optional(),
  new_email: z.string().optional(),
  new_phone: z.string().optional(),
  invited_at: z.string().optional(),
  action_link: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  confirmed_at: z.string().optional(),
  email_confirmed_at: z.string().optional(),
  phone_confirmed_at: z.string().optional(),
  last_sign_in_at: z.string().optional(),
  role: z.string().optional(),
  updated_at: z.string().optional(),
  is_anonymous: z.boolean().optional(),
  is_sso_user: z.boolean().optional(),
  deleted_at: z.string().optional(),
  banned_until: z.string().optional(),
  identities: z.array(authUserIdentityRowSchema).optional(),
});

export interface AuthUserIdentity {
  provider: string;
}

export interface AuthUserShape {
  id: string;
  aud: string;
  userMetadata: Record<string, unknown>;
  createdAt: Date;
  email: string | null;
  phone: string | null;
  role: string | null;
  updatedAt: Date | null;
  confirmedAt: Date | null;
  emailConfirmedAt: Date | null;
  phoneConfirmedAt: Date | null;
  lastSignInAt: Date | null;
  isAnonymous: boolean | null;
  isSsoUser: boolean | null;
  identities: readonly AuthUserIdentity[];
  newEmail: string | null;
}

export const authUserIdentitySchema = z.object({
  provider: z.string(),
}) satisfies z.ZodType<AuthUserIdentity>;

export const authUserShapeSchema = z.object({
  id: z.string(),
  aud: z.string(),
  userMetadata: z.record(z.string(), z.unknown()),
  createdAt: z.date(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.string().nullable(),
  updatedAt: z.date().nullable(),
  confirmedAt: z.date().nullable(),
  emailConfirmedAt: z.date().nullable(),
  phoneConfirmedAt: z.date().nullable(),
  lastSignInAt: z.date().nullable(),
  isAnonymous: z.boolean().nullable(),
  isSsoUser: z.boolean().nullable(),
  identities: z.array(authUserIdentitySchema),
  newEmail: z.string().nullable(),
}) satisfies z.ZodType<AuthUserShape>;

export class AuthUser implements AuthUserShape {
  readonly id: string;
  readonly aud: string;
  readonly userMetadata: Record<string, unknown>;
  readonly createdAt: Date;
  readonly email: string | null;
  readonly phone: string | null;
  readonly role: string | null;
  readonly updatedAt: Date | null;
  readonly confirmedAt: Date | null;
  readonly emailConfirmedAt: Date | null;
  readonly phoneConfirmedAt: Date | null;
  readonly lastSignInAt: Date | null;
  readonly isAnonymous: boolean | null;
  readonly isSsoUser: boolean | null;
  readonly identities: readonly AuthUserIdentity[];
  readonly newEmail: string | null;

  constructor(data: AuthUserShape) {
    validateWithSchemaOrThrow(data, authUserShapeSchema, "Invalid AuthUser");
    this.id = data.id;
    this.aud = data.aud;
    this.userMetadata = data.userMetadata;
    this.createdAt = data.createdAt;
    this.email = data.email;
    this.phone = data.phone;
    this.role = data.role;
    this.updatedAt = data.updatedAt;
    this.confirmedAt = data.confirmedAt;
    this.emailConfirmedAt = data.emailConfirmedAt;
    this.phoneConfirmedAt = data.phoneConfirmedAt;
    this.lastSignInAt = data.lastSignInAt;
    this.isAnonymous = data.isAnonymous;
    this.isSsoUser = data.isSsoUser;
    this.identities = data.identities;
    this.newEmail = data.newEmail;
    Object.freeze(this);
  }
}

export const authUserSchema = z.instanceof(AuthUser);

export function authUserFromAuth(authUser: User): AuthUser {
  validateWithSchemaOrThrow(authUser, authUserRowSchema, "Invalid auth user row");
  return new AuthUser({
    id: authUser.id,
    aud: authUser.aud,
    userMetadata: authUser.user_metadata ?? {},
    createdAt: new Date(authUser.created_at),
    email: authUser.email ?? null,
    phone: authUser.phone ?? null,
    role: authUser.role ?? null,
    updatedAt: authUser.updated_at ? new Date(authUser.updated_at) : null,
    confirmedAt: authUser.confirmed_at ? new Date(authUser.confirmed_at) : null,
    emailConfirmedAt: authUser.email_confirmed_at ? new Date(authUser.email_confirmed_at) : null,
    phoneConfirmedAt: authUser.phone_confirmed_at ? new Date(authUser.phone_confirmed_at) : null,
    lastSignInAt: authUser.last_sign_in_at ? new Date(authUser.last_sign_in_at) : null,
    isAnonymous: authUser.is_anonymous ?? null,
    isSsoUser: authUser.is_sso_user ?? null,
    identities: authUser.identities ?? [],
    newEmail: authUser.new_email ?? null,
  });
}
