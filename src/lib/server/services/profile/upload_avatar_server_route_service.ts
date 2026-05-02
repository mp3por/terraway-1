import { z } from "zod";
import { replaceAvatarServerRouteProvider } from "@server/providers/profile/replace_avatar_server_route_provider";
import { getProfileByIdServerRouteRepository } from "@server/repositories/profile/get_profile_by_id_server_route_repository";
import { updateProfileServerRouteRepository } from "@server/repositories/profile/update_profile_server_route_repository";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { userIsNotAnonymousOrThrow } from "@shared/auth/user_is_anonymous";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { ProfileWrite } from "@shared/domain/profile/profile_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Profile } from "@shared/domain/profile/profile";

export type UploadAvatarServerRouteServiceParams = {
  routeClient: SupabaseServerRouteClient;
  user: AuthUser;
  file: File;
};

export const uploadAvatarServerRouteServiceParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  user: authUserSchema,
  file: z.instanceof(File),
}) satisfies z.ZodType<UploadAvatarServerRouteServiceParams>;

export async function uploadAvatarServerRouteService(params: UploadAvatarServerRouteServiceParams): Promise<Profile> {
  validateWithSchemaOrThrow(params, uploadAvatarServerRouteServiceParamsSchema, "Invalid parameters");
  const { routeClient, user, file } = params;

  userIsNotAnonymousOrThrow({ user });

  const avatarUrl = await replaceAvatarServerRouteProvider({
    routeClient,
    userId: user.id,
    file,
  });

  const profile = await getProfileByIdServerRouteRepository({
    userId: user.id,
    client: routeClient,
  });

  const profileWrite = new ProfileWrite({
    ...profile,
    avatarUrl,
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
