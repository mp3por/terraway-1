/**
 * Test Supabase Admin Client
 *
 * Creates a Supabase admin client (service_role) pointing to the test instance.
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from process.env.
 * These are loaded from .env.test.local by the dotenv-cli wrapper in npm scripts.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type TestAdminClient = SupabaseClient;

export function createTestAdminClient(): TestAdminClient {
  const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set. Make sure .env.test.local exists and you are running via dotenv-cli (e.g. npm run test:api)."
    );
  }

  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Make sure .env.test.local exists and you are running via dotenv-cli (e.g. npm run test:api)."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
