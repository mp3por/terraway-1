import { z } from "zod";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { updateCurrentAuthUserServerRouteRepository } from "@server/repositories/user/update_current_auth_user_server_route_repository";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { passwordFormDataSchema } from "@shared/validations/password_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Profile } from "@shared/domain/profile/profile";

export type SetPasswordServerRouteServiceParams = {
  password: string;
  user: AuthUser;
  routeClient: SupabaseServerRouteClient;
};

export const setPasswordServerRouteServiceParamsSchema = z.object({
  password: passwordFormDataSchema.shape.password,
  user: authUserSchema,
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<SetPasswordServerRouteServiceParams>;

export async function setPasswordServerRouteService(params: SetPasswordServerRouteServiceParams): Promise<{ profile: Profile }> {
  validateWithSchemaOrThrow(params, setPasswordServerRouteServiceParamsSchema, "Invalid parameters");
  const { password, user, routeClient } = params;

  const beforeProfile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  const profileWriteOptimistic = new ProfileWrite({ ...beforeProfile, needsPassword: false });
  await updateProfileServerRouteRepository({
    userId: user.id,
    data: profileWriteOptimistic,
    client: routeClient,
  });

  try {
    const authUserWrite = new AuthUserWrite({ password });
    await updateCurrentAuthUserServerRouteRepository({
      data: authUserWrite,
      client: routeClient,
    });
  } catch (userUpdateError) {
    const rollbackProfileWrite = new ProfileWrite({ ...beforeProfile });
    await updateProfileServerRouteRepository({
      userId: user.id,
      data: rollbackProfileWrite,
      client: routeClient,
    });
    throw userUpdateError;
  }

  const profile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  return { profile };
}
