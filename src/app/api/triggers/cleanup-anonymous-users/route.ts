import { NextRequest } from "next/server";
import { cleanupAnonymousUsersController } from "@server/controllers/triggers/cleanup_anonymous_users_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseAdminClientOrThrow, type SupabaseAdminClient } from "@server/supabase/client_server_admin";

/**
 * POST /api/triggers/cleanup-anonymous-users
 *
 * Deletes inactive anonymous users (no activity for 30+ days).
 * Protected by CRON_SECRET. Call from EventBridge or manually.
 *
 * Returns: { deleted: number }
 */

function getCronSecret(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return request.headers.get("x-cron-secret");
}

export interface CleanupAnonymousUsersResponseDataSuccess extends ApiOk<{
  deleted: number;
}> {}

export interface CleanupAnonymousUsersResponseDataError extends ApiErr {}

export async function POST(request: NextRequest) {
  const secret = getCronSecret(request);
  const expectedSecret = process.env["CRON_SECRET"];

  if (!expectedSecret) {
    return jsonFail(new Error("CRON_SECRET is not configured"), 500);
  }

  if (!secret || secret !== expectedSecret) {
    return jsonFail(new Error("Unauthorized: invalid or missing CRON_SECRET"), 401);
  }

  let adminClient: SupabaseAdminClient;
  try {
    adminClient = createSupabaseAdminClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  try {
    const result = await cleanupAnonymousUsersController({ adminClient });
    return jsonOk<CleanupAnonymousUsersResponseDataSuccess["data"]>(result);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }
}
