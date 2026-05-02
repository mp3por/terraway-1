import { createMergeTokenController } from "@server/controllers/auth/create_merge_token_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";

/**
 * POST /api/auth/merge-token
 *
 * Called BEFORE login when the current user is anonymous.
 * Generates a secure token that proves ownership of the anonymous session.
 * This token is stored server-side and will be validated during merge.
 *
 * Flow:
 * 1. Client (anonymous user) calls this endpoint
 * 2. Server validates user is anonymous
 * 3. Server generates random token and stores it with anonymous_user_id
 * 4. Client receives token to use after logging in
 */

export interface CreateMergeTokenResponseDataSuccess extends ApiOk<{
  token: string;
}> {}

export interface CreateMergeTokenResponseError extends ApiErr {}

export async function POST() {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await createMergeTokenController({
      routeClient: supabase,
    });
    return applyCookies(jsonOk(result));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
