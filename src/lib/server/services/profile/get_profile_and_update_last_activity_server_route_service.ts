import { z } from "zod";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Profile } from "@shared/domain/profile/profile";

export type GetProfileAndUpdateLastActivityServerRouteServiceParams = {
  routeClient: SupabaseServerRouteClient;
  user: AuthUser;
};

export const getProfileAndUpdateLastActivityServerRouteServiceParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  user: authUserSchema,
}) satisfies z.ZodType<GetProfileAndUpdateLastActivityServerRouteServiceParams>;

export async function getProfileAndUpdateLastActivityServerRouteService(
  params: GetProfileAndUpdateLastActivityServerRouteServiceParams
): Promise<Profile> {
  validateWithSchemaOrThrow(params, getProfileAndUpdateLastActivityServerRouteServiceParamsSchema, "Invalid parameters");
  const { routeClient, user } = params;

  const profile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  const profileWrite = new ProfileWrite({
    ...profile,
    lastActivityAt: new Date(),
    updatedAt: new Date(),
  });

  await updateProfileServerRouteRepository({
    userId: user.id,
    data: profileWrite,
    client: routeClient,
  });

  return profile;
}
