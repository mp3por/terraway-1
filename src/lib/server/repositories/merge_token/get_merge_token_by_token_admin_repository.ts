import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { mergeTokenFromDatabase } from "@shared/domain/merge_token/merge_token";
import { NotFoundError } from "@shared/errors/not_found_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { MergeToken } from "@shared/domain/merge_token/merge_token";

export type GetMergeTokenByTokenAdminRepositoryParams = {
  token: string;
  adminClient: SupabaseAdminClient;
};

export const getMergeTokenByTokenAdminRepositoryParamsSchema = z.object({
  token: z.string().min(1, "Token is required"),
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<GetMergeTokenByTokenAdminRepositoryParams>;

export async function getMergeTokenByTokenAdminRepository(params: GetMergeTokenByTokenAdminRepositoryParams): Promise<MergeToken> {
  validateWithSchemaOrThrow(params, getMergeTokenByTokenAdminRepositoryParamsSchema, "Invalid parameters");
  const { token, adminClient } = params;
  const { data: row, error } = await adminClient.from("merge_tokens").select("*").eq("token", token).single();

  if (error) {
    if (error.code === "PGRST116") {
      throw new NotFoundError("Merge token not found");
    }
    throw error;
  }

  return mergeTokenFromDatabase(row);
}
