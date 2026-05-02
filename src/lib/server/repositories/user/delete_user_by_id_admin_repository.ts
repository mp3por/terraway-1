import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type DeleteUserByIdAdminRepositoryParams = {
  userId: string;
  adminClient: SupabaseAdminClient;
};

export const deleteUserByIdAdminRepositoryParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<DeleteUserByIdAdminRepositoryParams>;

/**
 * Deletes a user via auth.admin.deleteUser.
 * Database tables (profiles, merge_tokens) cascade automatically via FK.
 *
 * Call deleteUserScopedData first to remove storage objects before deleting the user,
 * as storage.objects may have FK to auth.users on hosted Supabase.
 */
export async function deleteUserByIdAdminRepository(params: DeleteUserByIdAdminRepositoryParams): Promise<void> {
  validateWithSchemaOrThrow(params, deleteUserByIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { userId, adminClient } = params;
  const { error } = await adminClient.auth.admin.deleteUser(userId);

  if (error) {
    throw error;
  }
}
