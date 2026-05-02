import type { NextRequest } from "next/server";
import { registerController } from "@server/controllers/auth/register_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";
import { authUserToApi, type AuthUserApi } from "@shared/domain/auth_user/auth_user_api";

export interface RegisterUserResponse extends ApiOk<{
  user: AuthUserApi;
}> {}

export interface RegisterUserError extends ApiErr {}

export async function POST(request: NextRequest) {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await registerController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk<RegisterUserResponse["data"]>({ user: authUserToApi(result.user) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
