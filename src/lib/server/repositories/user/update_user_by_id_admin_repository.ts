import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { authUserWriteSchema, authUserWriteToAdminUserAttributes } from "@shared/domain/auth_user/auth_user_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";

export type UpdateUserByIdAdminRepositoryParams = {
  userId: string;
  data: AuthUserWrite;
  adminClient: SupabaseAdminClient;
};

export const updateUserByIdAdminRepositoryParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  data: authUserWriteSchema,
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<UpdateUserByIdAdminRepositoryParams>;

export async function updateUserByIdAdminRepository(params: UpdateUserByIdAdminRepositoryParams): Promise<void> {
  validateWithSchemaOrThrow(params, updateUserByIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { userId, data, adminClient } = params;
  const attributes = authUserWriteToAdminUserAttributes(data);
  const { error } = await adminClient.auth.admin.updateUserById(userId, attributes);

  if (error) {
    throw error;
  }
}
