import { NextRequest } from "next/server";
import z from "zod";
import { getCurrentAuthUserServerRouteRepository } from "@server/repositories/user/get_current_auth_user_server_route_repository";
import { setPasswordServerRouteService } from "@server/services/auth/set_password_server_route_service";
import { ValidationError } from "@shared/errors/validation_error";
import { passwordFormDataSchema, type PasswordFormData } from "@shared/validations/password_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { SupabaseServerRouteClient } from "@server/supabase/client_server_route";
import type { Profile } from "@shared/domain/profile/profile";

export type SetPasswordControllerParams = {
  routeClient: SupabaseServerRouteClient;
  request: NextRequest;
};

const setPasswordControllerParamsSchema = z.object({
  routeClient: z.custom<SupabaseServerRouteClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<SetPasswordControllerParams>;

export async function setPasswordController(params: SetPasswordControllerParams): Promise<{ profile: Profile }> {
  validateWithSchemaOrThrow(params, setPasswordControllerParamsSchema, "Invalid parameters");
  const { routeClient, request } = params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  validateWithSchemaOrThrow(body, passwordFormDataSchema, "Invalid password");

  const { password } = body as PasswordFormData;

  const user = await getCurrentAuthUserServerRouteRepository({ client: routeClient });

  const { profile } = await setPasswordServerRouteService({
    password,
    user,
    routeClient,
  });

  return { profile };
}
