import { z } from "zod";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { profileWriteSchema, profileWriteToDatabase } from "@shared/domain/profile/profile_write";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { ProfileWrite } from "@shared/domain/profile/profile_write";

export type UpdateProfileServerRouteRepositoryParams = {
  userId: string;
  data: ProfileWrite;
  client: SupabaseServerRouteClient;
};

export const updateProfileServerRouteRepositoryParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  data: profileWriteSchema,
  client: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<UpdateProfileServerRouteRepositoryParams>;

export async function updateProfileServerRouteRepository(params: UpdateProfileServerRouteRepositoryParams): Promise<void> {
  validateWithSchemaOrThrow(params, updateProfileServerRouteRepositoryParamsSchema, "Invalid parameters");
  const { userId, data, client } = params;
  const updates = profileWriteToDatabase(data);

  const { error } = await client.from("profiles").update(updates).eq("id", userId);

  if (error) {
    throw error;
  }
}
