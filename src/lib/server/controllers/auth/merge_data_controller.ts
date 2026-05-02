import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { mergeAnonymousUserIntoUserServerRouteService } from "@server/services/auth/merge_anonymous_user_into_user_server_route_service";
import { createSupabaseAdminClientOrThrow } from "@server/supabase/client_server_admin";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { ValidationError } from "@shared/errors/validation_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import { mergeDataBodySchema, type MergeDataBody } from "./merge_data_body_schema";

export type MergeDataControllerParams = {
  routeClient: SupabaseServerRouteClient;
  request: NextRequest;
};

const mergeDataControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<MergeDataControllerParams>;

export async function mergeDataController(params: MergeDataControllerParams): Promise<{ success: true; merged: boolean }> {
  validateWithSchemaOrThrow(params, mergeDataControllerParamsSchema, "Invalid parameters");
  const { routeClient, request } = params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  validateWithSchemaOrThrow(body, mergeDataBodySchema, "Invalid merge token");

  const { token } = body as MergeDataBody;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const adminClient = createSupabaseAdminClientOrThrow();

  const { merged } = await mergeAnonymousUserIntoUserServerRouteService({
    token,
    user,
    adminClient,
    routeClient,
  });

  return {
    success: true,
    merged,
  };
}
