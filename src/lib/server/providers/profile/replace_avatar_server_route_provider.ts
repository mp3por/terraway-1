import { z } from "zod";
import { STORAGE_BUCKETS } from "@server/supabase/buckets";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { ALLOWED_EXTENSIONS } from "@shared/validations/avatar_body_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type ReplaceAvatarServerRouteProviderParams = {
  routeClient: SupabaseServerRouteClient;
  userId: string;
  file: File;
};

export const replaceAvatarServerRouteProviderParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  userId: z.string().min(1, "User ID is required"),
  file: z.instanceof(File),
}) satisfies z.ZodType<ReplaceAvatarServerRouteProviderParams>;

export async function replaceAvatarServerRouteProvider(params: ReplaceAvatarServerRouteProviderParams): Promise<string> {
  validateWithSchemaOrThrow(params, replaceAvatarServerRouteProviderParamsSchema, "Invalid parameters");
  const { routeClient, userId, file } = params;

  const fileExt = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const filePath = `${userId}/avatar.${fileExt}`;

  const oldAvatarPaths = ALLOWED_EXTENSIONS.map((ext) => `${userId}/avatar.${ext}`);
  const { error: removeError } = await routeClient.storage.from(STORAGE_BUCKETS.AVATARS).remove(oldAvatarPaths);

  if (removeError) {
    throw removeError;
  }

  const { error: uploadError } = await routeClient.storage.from(STORAGE_BUCKETS.AVATARS).upload(filePath, file, { upsert: true });

  if (uploadError) {
    throw uploadError;
  }

  const {
    data: { publicUrl },
  } = routeClient.storage.from(STORAGE_BUCKETS.AVATARS).getPublicUrl(filePath);

  return `${publicUrl}?t=${Date.now()}`;
}
