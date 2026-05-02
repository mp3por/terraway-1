import { z } from "zod";
import { cleanupAnonymousUsersAdminService } from "@server/services/triggers/cleanup_anonymous_users_admin_service";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type CleanupAnonymousUsersControllerParams = {
  adminClient: SupabaseAdminClient;
};

export const cleanupAnonymousUsersControllerParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<CleanupAnonymousUsersControllerParams>;

export async function cleanupAnonymousUsersController(params: CleanupAnonymousUsersControllerParams): Promise<{ deleted: number }> {
  validateWithSchemaOrThrow(params, cleanupAnonymousUsersControllerParamsSchema, "Invalid parameters");
  const { adminClient } = params;

  return cleanupAnonymousUsersAdminService({ adminClient });
}
