import { NextRequest } from "next/server";
import { mergeDataController } from "@server/controllers/auth/merge_data_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";

/**
 * POST /api/auth/merge-data
 *
 * Called AFTER login with a merge token obtained before login.
 * Validates the token and merges profile data from the anonymous user
 * into the logged-in user's account.
 *
 * Flow:
 * 1. Client (now logged in as existing user) calls this with the merge token
 * 2. Server validates token exists, not expired, and matches stored anonymous_user_id
 * 3. Server merges non-null profile fields from anonymous → logged-in user
 * 4. Server deletes merge token (one-time use)
 * 5. Server deletes anonymous user (cleanup)
 *
 * Security:
 * - Token was issued to a specific anonymous user (stored in DB)
 * - Token expires after 10 minutes
 * - Only service_role can access merge_tokens table
 */

export interface MergeDataResponseDataSuccess extends ApiOk<{
  success: boolean;
  merged: boolean;
}> {}

export interface MergeDataResponseError extends ApiErr {}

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
    const result = await mergeDataController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk(result));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
