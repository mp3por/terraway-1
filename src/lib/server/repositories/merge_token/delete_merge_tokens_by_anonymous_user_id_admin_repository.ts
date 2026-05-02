import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type DeleteMergeTokensByAnonymousUserIdAdminRepositoryParams = {
  anonymousUserId: string;
  adminClient: SupabaseAdminClient;
};

export const deleteMergeTokensByAnonymousUserIdAdminRepositoryParamsSchema = z.object({
  anonymousUserId: z.string().min(1, "Anonymous user id is required"),
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<DeleteMergeTokensByAnonymousUserIdAdminRepositoryParams>;

export async function deleteMergeTokensByAnonymousUserIdAdminRepository(
  params: DeleteMergeTokensByAnonymousUserIdAdminRepositoryParams
): Promise<void> {
  validateWithSchemaOrThrow(params, deleteMergeTokensByAnonymousUserIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { anonymousUserId, adminClient } = params;
  const { error } = await adminClient.from("merge_tokens").delete().eq("anonymous_user_id", anonymousUserId);

  if (error) {
    throw error;
  }
}
