import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { registerServerRouteService } from "@server/services/auth/register_server_route_service";
import { type SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import { ValidationError } from "@shared/errors/validation_error";
import { registerFormDataSchema, type RegisterFormData } from "@shared/validations/register_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

export type RegisterControllerParams = {
  routeClient: SupabaseServerRouteClient;
  request: NextRequest;
};

const registerControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<RegisterControllerParams>;

export async function registerController(params: RegisterControllerParams): Promise<{ user: AuthUser }> {
  validateWithSchemaOrThrow(params, registerControllerParamsSchema, "Invalid parameters");
  const { routeClient, request } = params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  validateWithSchemaOrThrow(body, registerFormDataSchema, "Invalid request");

  const { email, fullName } = body as RegisterFormData;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const { user: resultUser } = await registerServerRouteService({
    email,
    fullName,
    user,
    routeClient,
    emailRedirectTo: `${request.nextUrl.origin}/profile?refresh=true`,
  });

  return { user: resultUser };
}
