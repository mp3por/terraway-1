import { z } from "zod";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { updateCurrentAuthUserServerRouteRepository } from "@server/repositories/user/update_current_auth_user_server_route_repository";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { userIsAnonymousOrThrow } from "@shared/auth/user_is_anonymous";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { AuthUserWrite } from "@shared/domain/auth_user/auth_user_write";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { registerFormDataSchema } from "@shared/validations/register_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type RegisterServerRouteServiceParams = {
  email: string;
  fullName: string;
  user: AuthUser;
  routeClient: SupabaseServerRouteClient;
  emailRedirectTo: string;
};

export const registerServerRouteServiceParamsSchema = z.object({
  email: registerFormDataSchema.shape.email,
  fullName: registerFormDataSchema.shape.fullName,
  user: authUserSchema,
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  emailRedirectTo: z.string().min(1, "Email redirect URL is required"),
}) satisfies z.ZodType<RegisterServerRouteServiceParams>;

export async function registerServerRouteService(params: RegisterServerRouteServiceParams): Promise<{ user: AuthUser }> {
  validateWithSchemaOrThrow(params, registerServerRouteServiceParamsSchema, "Invalid parameters");
  const { email, fullName, user, routeClient, emailRedirectTo } = params;

  userIsAnonymousOrThrow({ user });

  const beforeProfile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  const profileWriteOptimistic = new ProfileWrite({
    ...beforeProfile,
    fullName,
    email,
    needsPassword: true,
  });
  await updateProfileServerRouteRepository({
    userId: user.id,
    data: profileWriteOptimistic,
    client: routeClient,
  });

  try {
    const authUserWrite = new AuthUserWrite({
      email,
      data: { full_name: fullName },
    });
    await updateCurrentAuthUserServerRouteRepository({
      data: authUserWrite,
      client: routeClient,
      options: { emailRedirectTo },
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

  const userResult = await getCurrentAuthUserServerRouteRepository({
    client: routeClient,
  });

  return { user: userResult };
}
