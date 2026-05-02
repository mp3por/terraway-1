import { randomBytes } from "crypto";
import { z } from "zod";
import { createMergeTokenAdminRepository } from "@server/repositories/merge_token/create_merge_token_admin_repository";
import { deleteMergeTokensByAnonymousUserIdAdminRepository } from "@server/repositories/merge_token/delete_merge_tokens_by_anonymous_user_id_admin_repository";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { userIsAnonymousOrThrow } from "@shared/auth/user_is_anonymous";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { MergeTokenWrite } from "@shared/domain/merge_token/merge_token_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type CreateMergeTokenServerRouteServiceParams = {
  user: AuthUser;
  adminClient: SupabaseAdminClient;
};

export const createMergeTokenServerRouteServiceParamsSchema = z.object({
  user: authUserSchema,
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<CreateMergeTokenServerRouteServiceParams>;

export async function createMergeTokenServerRouteService(params: CreateMergeTokenServerRouteServiceParams): Promise<{ token: string }> {
  validateWithSchemaOrThrow(params, createMergeTokenServerRouteServiceParamsSchema, "Invalid parameters");
  const { user, adminClient } = params;

  userIsAnonymousOrThrow({ user });

  const token = randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  await deleteMergeTokensByAnonymousUserIdAdminRepository({
    anonymousUserId: user.id,
    adminClient,
  });

  const mergeToken = new MergeTokenWrite({
    token,
    anonymousUserId: user.id,
    createdAt: now,
    expiresAt,
  });

  await createMergeTokenAdminRepository({
    mergeToken,
    adminClient,
  });

  return { token };
}
