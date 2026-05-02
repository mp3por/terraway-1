import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type DeleteMergeTokenByIdAdminRepositoryParams = {
  id: string;
  adminClient: SupabaseAdminClient;
};

export const deleteMergeTokenByIdAdminRepositoryParamsSchema = z.object({
  id: z.string().min(1, "Id is required"),
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<DeleteMergeTokenByIdAdminRepositoryParams>;

export async function deleteMergeTokenByIdAdminRepository(params: DeleteMergeTokenByIdAdminRepositoryParams): Promise<void> {
  validateWithSchemaOrThrow(params, deleteMergeTokenByIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { id, adminClient } = params;
  const { error } = await adminClient.from("merge_tokens").delete().eq("id", id);

  if (error) {
    throw error;
  }
}
