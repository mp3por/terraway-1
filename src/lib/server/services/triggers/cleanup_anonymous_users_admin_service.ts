import { z } from "zod";
import { findInactiveAnonymousUserIdsAdminRepository } from "@server/repositories/user/find_inactive_anonymous_user_ids_admin_repository";
import { deleteUserAdminService } from "@server/services/user/delete_user_admin_service";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type CleanupAnonymousUsersAdminServiceParams = {
  adminClient: SupabaseAdminClient;
};

export const cleanupAnonymousUsersAdminServiceParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<CleanupAnonymousUsersAdminServiceParams>;

/**
 * Deletes inactive anonymous users (no activity for 30+ days).
 * Best-effort: deletes as many as possible even if some fail.
 */
export async function cleanupAnonymousUsersAdminService(params: CleanupAnonymousUsersAdminServiceParams): Promise<{ deleted: number }> {
  validateWithSchemaOrThrow(params, cleanupAnonymousUsersAdminServiceParamsSchema, "Invalid parameters");
  const { adminClient } = params;

  const userIds = await findInactiveAnonymousUserIdsAdminRepository({ adminClient });

  const results = await Promise.allSettled(userIds.map((userId) => deleteUserAdminService({ adminClient, userId })));

  const deleted = results.filter((r) => r.status === "fulfilled").length;

  return { deleted };
}
