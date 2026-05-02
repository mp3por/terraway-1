import { z } from "zod";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { authUserWriteSchema, authUserWriteToUserAttributes } from "@shared/domain/auth_user/auth_user_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";

export type UpdateCurrentAuthUserServerRouteRepositoryParams = {
  data: AuthUserWrite;
  client: SupabaseServerRouteClient;
  options?: { emailRedirectTo?: string };
};

export const updateCurrentAuthUserServerRouteRepositoryParamsSchema = z.object({
  data: authUserWriteSchema,
  client: z.custom<SupabaseServerRouteClient>((val) => val != null),
  options: z
    .object({
      emailRedirectTo: z.string().optional(),
    })
    .optional(),
});

export async function updateCurrentAuthUserServerRouteRepository(params: UpdateCurrentAuthUserServerRouteRepositoryParams): Promise<void> {
  validateWithSchemaOrThrow(params, updateCurrentAuthUserServerRouteRepositoryParamsSchema, "Invalid parameters");
  const { data, client, options } = params;
  const attributes = authUserWriteToUserAttributes(data);
  const { error } = await client.auth.updateUser(attributes, options);

  if (error) {
    throw error;
  }
}
