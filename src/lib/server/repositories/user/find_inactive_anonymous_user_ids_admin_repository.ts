import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type FindInactiveAnonymousUserIdsAdminRepositoryParams = {
  adminClient: SupabaseAdminClient;
};

export const findInactiveAnonymousUserIdsAdminRepositoryParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<FindInactiveAnonymousUserIdsAdminRepositoryParams>;

/**
 * Returns user IDs of inactive anonymous users (no activity for 30+ days).
 * Calls the get_inactive_anonymous_user_ids RPC.
 */
export async function findInactiveAnonymousUserIdsAdminRepository(params: FindInactiveAnonymousUserIdsAdminRepositoryParams): Promise<string[]> {
  validateWithSchemaOrThrow(params, findInactiveAnonymousUserIdsAdminRepositoryParamsSchema, "Invalid parameters");
  const { adminClient } = params;
  const { data, error } = await adminClient.rpc("get_inactive_anonymous_user_ids");

  if (error) {
    throw error;
  }

  return (data ?? []) as string[];
}
