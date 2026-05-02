import { z } from "zod";
import { UnauthorizedUserServerRouteError } from "@server/supabase/client_server_route";
import { authUserFromAuth } from "@shared/domain/auth_user/auth_user";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type GetCurrentAuthUserServerRouteRepositoryParams = {
  client: SupabaseServerRouteClient;
};

export const getCurrentAuthUserServerRouteRepositoryParamsSchema = z.object({
  client: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<GetCurrentAuthUserServerRouteRepositoryParams>;

export async function getCurrentAuthUserServerRouteRepository(params: GetCurrentAuthUserServerRouteRepositoryParams): Promise<AuthUser> {
  validateWithSchemaOrThrow(params, getCurrentAuthUserServerRouteRepositoryParamsSchema, "Invalid parameters");
  const { client } = params;
  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    const message = error?.message ?? "Unauthorized";
    throw new UnauthorizedUserServerRouteError(message);
  }

  return authUserFromAuth(data.user);
}
