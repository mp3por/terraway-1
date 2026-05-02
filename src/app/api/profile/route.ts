import type { NextRequest } from "next/server";
import { getProfileController } from "@server/controllers/profile/get_profile_controller";
import { updateProfileController } from "@server/controllers/profile/update_profile_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";
import { profileToApi, type ProfileApi } from "@shared/domain/profile/profile_api";

/**
 * GET /api/profile
 *
 * Returns the profile for the currently authenticated user.
 *
 * Security:
 * - Uses the authenticated user's session from cookies (server client)
 * - Queries profiles by user.id
 */

export interface GetProfileResponseDataSuccess extends ApiOk<{
  profile: ProfileApi;
}> {}

export interface GetProfileResponseDataError extends ApiErr {}

export async function GET(_request: NextRequest) {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await getProfileController({
      routeClient: supabase,
    });
    return applyCookies(jsonOk<GetProfileResponseDataSuccess["data"]>({ profile: profileToApi(result.profile) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}

export interface PutProfileResponseDataSuccess extends ApiOk<{
  profile: ProfileApi;
}> {}

export interface PutProfileResponseDataError extends ApiErr {}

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
    const result = await updateProfileController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk<PutProfileResponseDataSuccess["data"]>(result));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
