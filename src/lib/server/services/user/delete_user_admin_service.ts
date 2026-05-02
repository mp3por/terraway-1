import { z } from "zod";
import { deleteUserScopedDataAdminProvider } from "@server/providers/user/delete_user_scoped_data_admin_provider";
import { deleteUserByIdAdminRepository } from "@server/repositories/user/delete_user_by_id_admin_repository";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type DeleteUserAdminServiceParams = {
  adminClient: SupabaseAdminClient;
  userId: string;
};

export const deleteUserAdminServiceParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
  userId: z.string().min(1, "User ID is required"),
}) satisfies z.ZodType<DeleteUserAdminServiceParams>;

/**
 * Deletes a user and all their user-scoped data (storage objects).
 * Database tables (profiles, merge_tokens) cascade automatically via FK.
 *
 * Must delete storage objects before auth.admin.deleteUser() because
 * storage.objects may have FK to auth.users on hosted Supabase.
 */
export async function deleteUserAdminService(params: DeleteUserAdminServiceParams): Promise<void> {
  validateWithSchemaOrThrow(params, deleteUserAdminServiceParamsSchema, "Invalid parameters");
  const { adminClient, userId } = params;
  await deleteUserScopedDataAdminProvider({ adminClient, userId });
  await deleteUserByIdAdminRepository({ userId, adminClient });
}
