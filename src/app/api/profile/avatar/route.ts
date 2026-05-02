import { NextRequest } from "next/server";
import { uploadAvatarController } from "@server/controllers/profile/upload_avatar_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";
import { type ProfileApi } from "@shared/domain/profile/profile_api";

/**
 * POST /api/profile/avatar
 *
 * Uploads an avatar image for the authenticated user.
 * Accepts multipart/form-data with field "avatar".
 *
 * Validation (server-side):
 * - File must be an image (MIME type image/*)
 * - Size <= 2MB
 * - Extension in allowlist: jpg, jpeg, png, gif, webp
 */

export interface PostAvatarResponseDataSuccess extends ApiOk<{
  profile: ProfileApi;
}> {}

export interface PostAvatarResponseDataError extends ApiErr {}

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
    const result = await uploadAvatarController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk<PostAvatarResponseDataSuccess["data"]>(result));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
