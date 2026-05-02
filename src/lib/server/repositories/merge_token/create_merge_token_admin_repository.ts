import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { mergeTokenFromDatabase } from "@shared/domain/merge_token/merge_token";
import { type MergeTokenWrite, mergeTokenWriteSchema, mergeTokenWriteToDatabaseCreate } from "@shared/domain/merge_token/merge_token_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { MergeToken } from "@shared/domain/merge_token/merge_token";

export type CreateMergeTokenAdminRepositoryParams = {
  mergeToken: MergeTokenWrite;
  adminClient: SupabaseAdminClient;
};

export const createMergeTokenAdminRepositoryParamsSchema = z.object({
  mergeToken: mergeTokenWriteSchema,
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<CreateMergeTokenAdminRepositoryParams>;

export async function createMergeTokenAdminRepository(params: CreateMergeTokenAdminRepositoryParams): Promise<MergeToken> {
  validateWithSchemaOrThrow(params, createMergeTokenAdminRepositoryParamsSchema, "Invalid parameters");
  const { mergeToken, adminClient } = params;
  const insertRow = mergeTokenWriteToDatabaseCreate(mergeToken);
  const { data: row, error } = await adminClient.from("merge_tokens").insert(insertRow).select().single();

  if (error) {
    throw error;
  }

  return mergeTokenFromDatabase(row);
}
