import { z } from "zod";
import { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { profileFromDatabase } from "@shared/domain/profile/profile";
import { NotFoundError } from "@shared/errors/not_found_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Profile } from "@shared/domain/profile/profile";

export type GetProfileByIdServerRouteRepositoryParams = {
  userId: string;
  client: SupabaseServerRouteClient;
};

export const getProfileByIdServerRouteRepositoryParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  client: z.custom<SupabaseServerRouteClient>((val) => val != null),
}) satisfies z.ZodType<GetProfileByIdServerRouteRepositoryParams>;

export async function getProfileByIdServerRouteRepository(params: GetProfileByIdServerRouteRepositoryParams): Promise<Profile> {
  validateWithSchemaOrThrow(params, getProfileByIdServerRouteRepositoryParamsSchema, "Invalid parameters");
  const { userId, client } = params;
  const { data: row, error } = await client.from("profiles").select("*").eq("id", userId).single();

  if (error) {
    if (error.code === "PGRST116") {
      throw new NotFoundError("Profile not found");
    }
    throw error;
  }

  return profileFromDatabase(row);
}
