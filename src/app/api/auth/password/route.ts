import type { NextRequest } from "next/server";
import { setPasswordController } from "@server/controllers/auth/set_password_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";
import { profileToApi, type ProfileApi } from "@shared/domain/profile/profile_api";

export interface PutSetPasswordResponseDataSuccess extends ApiOk<{
  profile: ProfileApi;
}> {}

export interface PutSetPasswordResponseDataError extends ApiErr {}

export async function PUT(request: NextRequest) {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await setPasswordController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk<PutSetPasswordResponseDataSuccess["data"]>({ profile: profileToApi(result.profile) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
