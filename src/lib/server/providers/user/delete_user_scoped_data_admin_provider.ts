import { z } from "zod";
import { USER_SCOPED_BUCKET_IDS } from "@server/supabase/buckets";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type DeleteUserScopedDataAdminProviderParams = {
  adminClient: SupabaseAdminClient;
  userId: string;
};

const deleteUserScopedDataAdminProviderParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
  userId: z.string().min(1, "User ID is required"),
}) satisfies z.ZodType<DeleteUserScopedDataAdminProviderParams>;

/**
 * Deletes storage objects in USER_SCOPED_BUCKET_IDS for the user.
 * Best-effort: catches and ignores errors (e.g. bucket empty, network issues).
 * Does not throw.
 */
export async function deleteUserScopedDataAdminProvider(parameters: DeleteUserScopedDataAdminProviderParams): Promise<void> {
  validateWithSchemaOrThrow(parameters, deleteUserScopedDataAdminProviderParamsSchema, "Invalid parameters");
  const { adminClient, userId } = parameters;
  for (const bucketId of USER_SCOPED_BUCKET_IDS) {
    try {
      const { data: files, error: listError } = await adminClient.storage.from(bucketId).list(userId);

      if (listError) continue;

      if (files && files.length > 0) {
        const paths = files.filter((f): f is typeof f & { name: string } => Boolean(f.name)).map((f) => `${userId}/${f.name}`);

        if (paths.length > 0) {
          await adminClient.storage.from(bucketId).remove(paths);
        }
      }
    } catch {
      // Best-effort: ignore errors
    }
  }
}
