import { NextRequest } from "next/server";
import z from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { uploadAvatarServerRouteService } from "@server/services/profile/upload_avatar_server_route_service";
import { type SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { profileToApi, type ProfileApi } from "@shared/domain/profile/profile_api";
import { ValidationError } from "@shared/errors/validation_error";
import { avatarBodySchema } from "@shared/validations/avatar_body_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type UploadAvatarControllerParams = {
  routeClient: SupabaseServerRouteClient;
  request: NextRequest;
};

const uploadAvatarControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<UploadAvatarControllerParams>;

export async function uploadAvatarController(params: UploadAvatarControllerParams): Promise<{ profile: ProfileApi }> {
  validateWithSchemaOrThrow(params, uploadAvatarControllerParamsSchema, "Invalid parameters");
  const { routeClient, request } = params;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  const body = { avatar: formData.get("avatar") };
  validateWithSchemaOrThrow(body, avatarBodySchema, "Invalid avatar");
  const { avatar } = body as { avatar: File };

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const profile = await uploadAvatarServerRouteService({
    routeClient,
    user,
    file: avatar,
  });

  return {
    profile: profileToApi(profile),
  };
}
