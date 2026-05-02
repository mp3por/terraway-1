import { z } from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { createMergeTokenServerRouteService } from "@server/services/auth/create_merge_token_server_route_service";
import { createSupabaseAdminClientOrThrow } from "@server/supabase/client_server_admin";
import { type SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type CreateMergeTokenControllerParams = {
  routeClient: SupabaseServerRouteClient;
};

const createMergeTokenControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<CreateMergeTokenControllerParams>;

export async function createMergeTokenController(params: CreateMergeTokenControllerParams): Promise<{ token: string }> {
  validateWithSchemaOrThrow(params, createMergeTokenControllerParamsSchema, "Invalid parameters");
  const { routeClient } = params;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });
  const adminClient = createSupabaseAdminClientOrThrow();

  return createMergeTokenServerRouteService({
    user,
    adminClient,
  });
}
