import { z } from "zod";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { authUserFromAuth } from "@shared/domain/auth_user/auth_user";
import { NotFoundError } from "@shared/errors/not_found_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type GetUserByIdAdminRepositoryParams = {
  userId: string;
  adminClient: SupabaseAdminClient;
};

export const getUserByIdAdminRepositoryParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<GetUserByIdAdminRepositoryParams>;

export async function getUserByIdAdminRepository(params: GetUserByIdAdminRepositoryParams): Promise<AuthUser> {
  validateWithSchemaOrThrow(params, getUserByIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { userId, adminClient } = params;
  const { data, error } = await adminClient.auth.admin.getUserById(userId);

  if (error) {
    throw error;
  }

  if (!data.user) {
    throw new NotFoundError("User not found");
  }

  return authUserFromAuth(data.user);
}
