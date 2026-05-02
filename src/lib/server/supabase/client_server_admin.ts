import { createClient } from "@supabase/supabase-js";
import type { Database } from "@shared/supabase/types";

/**
 * Creates a Supabase client with service_role privileges.
 * This bypasses RLS and should ONLY be used in server-side code (API routes).
 *
 * Use cases:
 * - Accessing merge_tokens table (no client policies)
 * - Deleting anonymous users after merge
 * - Any operation that needs to bypass RLS
 *
 * @throws Error if required environment variables are not set
 */

export type SupabaseAdminClient = ReturnType<typeof createClient<Database>>;

export class CreateSupabaseAdminClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreateSupabaseAdminClientError";
  }
}

export function createSupabaseAdminClientOrThrow(): SupabaseAdminClient {
  try {
    const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"];
    const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

    if (!supabaseUrl) {
      throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
    }

    if (!serviceRoleKey) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY is not set. " +
          "For local dev: add to .env.local. " +
          "For cloud: add to AWS SSM Parameter Store at /foodobox/{env}/SUPABASE_SERVICE_ROLE_KEY"
      );
    }

    const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    return supabase;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create Supabase admin client";
    throw new CreateSupabaseAdminClientError(message);
  }
}
