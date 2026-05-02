import { z } from "zod";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { profileFormDataSchema } from "@shared/validations/profile_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Profile } from "@shared/domain/profile/profile";

export type UpdateProfileServerRouteServiceParams = {
  routeClient: SupabaseServerRouteClient;
  user: AuthUser;
  fullName: string;
};

export const updateProfileServerRouteServiceParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  user: authUserSchema,
  fullName: profileFormDataSchema.shape.fullName,
}) satisfies z.ZodType<UpdateProfileServerRouteServiceParams>;

export async function updateProfileServerRouteService(params: UpdateProfileServerRouteServiceParams): Promise<Profile> {
  validateWithSchemaOrThrow(params, updateProfileServerRouteServiceParamsSchema, "Invalid parameters");
  const { routeClient, user, fullName } = params;

  const profile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  if (profile.fullName === fullName) {
    return profile;
  }

  const profileWrite = new ProfileWrite({
    ...profile,
    fullName,
    updatedAt: new Date(),
  });

  await updateProfileServerRouteRepository({
    userId: user.id,
    data: profileWrite,
    client: routeClient,
  });

  return getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });
}
