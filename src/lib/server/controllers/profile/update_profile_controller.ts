import { NextRequest } from "next/server";
import z from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { updateProfileServerRouteService } from "@server/services/profile/update_profile_server_route_service";
import { type SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { ProfileApi, profileToApi } from "@shared/domain/profile/profile_api";
import { ValidationError } from "@shared/errors/validation_error";
import { profileFormDataSchema, type ProfileFormData } from "@shared/validations/profile_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type UpdateProfileControllerParams = {
  routeClient: SupabaseServerRouteClient;
  request: NextRequest;
};

const updateProfileControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<UpdateProfileControllerParams>;

export async function updateProfileController(params: UpdateProfileControllerParams): Promise<{ profile: ProfileApi }> {
  validateWithSchemaOrThrow(params, updateProfileControllerParamsSchema, "Invalid parameters");
  const { routeClient, request } = params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  validateWithSchemaOrThrow(body, profileFormDataSchema, "Invalid request");

  const { fullName } = body as ProfileFormData;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const profile = await updateProfileServerRouteService({
    routeClient,
    user,
    fullName,
  });

  return { profile: profileToApi(profile) };
}
