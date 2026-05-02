import { z } from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { getProfileAndUpdateLastActivityServerRouteService } from "@server/services/profile/get_profile_and_update_last_activity_server_route_service";
import { type SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Profile } from "@shared/domain/profile/profile";

export type GetProfileControllerParams = {
  routeClient: SupabaseServerRouteClient;
};

const getProfileControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<GetProfileControllerParams>;

export async function getProfileController(params: GetProfileControllerParams): Promise<{ profile: Profile }> {
  validateWithSchemaOrThrow(params, getProfileControllerParamsSchema, "Invalid parameters");
  const { routeClient } = params;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const profile = await getProfileAndUpdateLastActivityServerRouteService({
    routeClient,
    user,
  });

  return { profile };
}
