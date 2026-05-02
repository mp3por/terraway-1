import { z } from "zod";
import { mergeDataBodySchema } from "@server/controllers/auth/merge_data_body_schema";
import { deleteMergeTokenByIdAdminRepository } from "@server/repositories/merge_token/delete_merge_token_by_id_admin_repository";
import { getMergeTokenByTokenAdminRepository } from "@server/repositories/merge_token/get_merge_token_by_token_admin_repository";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { deleteUserAdminService } from "@server/services/user/delete_user_admin_service";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { userIsNotAnonymousOrThrow } from "@shared/auth/user_is_anonymous";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { MergeAnonymousUserIntoUserError } from "@shared/errors/merge_anonymous_user_into_user_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type MergeAnonymousUserIntoUserServerRouteServiceParams = {
  token: string;
  user: AuthUser;
  adminClient: SupabaseAdminClient;
  routeClient: SupabaseServerRouteClient;
};

export const mergeAnonymousUserIntoUserServerRouteServiceParamsSchema = z.object({
  token: mergeDataBodySchema.shape.token,
  user: authUserSchema,
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<MergeAnonymousUserIntoUserServerRouteServiceParams>;

export async function mergeAnonymousUserIntoUserServerRouteService(
  params: MergeAnonymousUserIntoUserServerRouteServiceParams
): Promise<{ merged: boolean }> {
  validateWithSchemaOrThrow(params, mergeAnonymousUserIntoUserServerRouteServiceParamsSchema, "Invalid parameters");
  const { token, user, adminClient, routeClient } = params;

  userIsNotAnonymousOrThrow({ user });

  const targetUserId = user.id;

  const mergeToken = await getMergeTokenByTokenAdminRepository({
    token,
    adminClient,
  });

  if (mergeToken.expiresAt < new Date()) {
    await deleteMergeTokenByIdAdminRepository({
      id: mergeToken.id,
      adminClient,
    });
    throw new MergeAnonymousUserIntoUserError("Expired merge token");
  }

  const anonymousUserId = mergeToken.anonymousUserId;

  if (anonymousUserId === targetUserId) {
    throw new MergeAnonymousUserIntoUserError("Cannot merge user into themselves");
  }

  const anonProfile = await getProfileByIdServerRouteRepository({
    userId: anonymousUserId,
    client: routeClient,
  });

  const targetProfile = await getProfileByIdServerRouteRepository({
    userId: targetUserId,
    client: routeClient,
  });

  const updates: { fullName?: string | null; avatarUrl?: string | null } = {};
  if (anonProfile.fullName && !targetProfile.fullName) {
    updates.fullName = anonProfile.fullName;
  }
  if (anonProfile.avatarUrl && !targetProfile.avatarUrl) {
    updates.avatarUrl = anonProfile.avatarUrl;
  }

  let merged = false;
  if (Object.keys(updates).length > 0) {
    const mergedProfile = { ...targetProfile, ...updates, updatedAt: new Date() };
    const profileWrite = new ProfileWrite(mergedProfile);
    await updateProfileServerRouteRepository({
      userId: targetUserId,
      data: profileWrite,
      client: routeClient,
    });
    merged = true;
  }

  await deleteMergeTokenByIdAdminRepository({
    id: mergeToken.id,
    adminClient,
  });

  await deleteUserAdminService({
    adminClient,
    userId: anonymousUserId,
  });

  return { merged };
}
