/**
 * Test Database Client
 *
 * Provides typed helper functions for directly querying the test database
 * to verify state in API integration tests. Uses the Supabase admin client
 * (service_role key bypasses RLS) to query tables via PostgREST.
 *
 * Usage:
 *   const db = createTestDbClient({ adminClient });
 *   const profile = await db.getProfileByUserId(userId);
 *   const mergeTokens = await db.getMergeTokensByAnonymousUserId(anonId);
 */

import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { TestAdminClient } from "./test_supabase_client";

export type TestDbProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type TestDbMergeToken = {
  id: string;
  token: string;
  anonymous_user_id: string;
  created_at: string;
  expires_at: string;
};

export type TestDbClient = {
  /** Get a profile row by user ID (auth.users.id = profiles.id). Returns null if not found. */
  getProfileByUserId: (userId: string) => Promise<TestDbProfile | null>;
  /** Get a profile row by exact `full_name` match. Returns null if not found or multiple rows. */
  getProfileByFullName: (parameters: { fullName: string }) => Promise<TestDbProfile | null>;
  /** `profiles.id` (same as `auth.users.id`) for a row with this email, or null. */
  getUserIdByProfileEmail: (email: string) => Promise<string | null>;
  /** Get all merge_tokens rows for an anonymous user ID. */
  getMergeTokensByAnonymousUserId: (anonymousUserId: string) => Promise<TestDbMergeToken[]>;
  /** Get a single merge_token by its token value. Returns null if not found. */
  getMergeTokenByToken: (token: string) => Promise<TestDbMergeToken | null>;
  /** Count rows in a table matching an optional filter. */
  countRows: (table: string, filter?: Record<string, string>) => Promise<number>;
};

const getUserIdByProfileEmailParamsSchema = z.object({
  email: z.string().min(1),
});

const getProfileByFullNameParamsSchema = z.object({
  fullName: z.string().min(1),
});

export function createTestDbClient(params: { adminClient: TestAdminClient }): TestDbClient {
  const { adminClient } = params;

  return {
    getProfileByUserId: async (userId: string): Promise<TestDbProfile | null> => {
      const { data, error } = await adminClient.from("profiles").select("*").eq("id", userId).maybeSingle();

      if (error) {
        throw new Error(`Failed to get profile for user ${userId}: ${error.message}`);
      }

      return data as TestDbProfile | null;
    },

    getProfileByFullName: async ({ fullName }: { fullName: string }): Promise<TestDbProfile | null> => {
      validateWithSchemaOrThrow({ fullName }, getProfileByFullNameParamsSchema, "Invalid parameters");
      const { data, error } = await adminClient.from("profiles").select("*").eq("full_name", fullName).maybeSingle();

      if (error) {
        throw new Error(`Failed to get profile by full name: ${error.message}`);
      }

      return data as TestDbProfile | null;
    },

    getUserIdByProfileEmail: async (email: string): Promise<string | null> => {
      validateWithSchemaOrThrow({ email }, getUserIdByProfileEmailParamsSchema, "Invalid parameters");
      const { data, error } = await adminClient.from("profiles").select("id").eq("email", email).maybeSingle();
      if (error) {
        throw new Error(`Failed to get profile by email: ${error.message}`);
      }
      if (data == null) {
        return null;
      }
      return (data as { id: string }).id;
    },

    getMergeTokensByAnonymousUserId: async (anonymousUserId: string): Promise<TestDbMergeToken[]> => {
      const { data, error } = await adminClient.from("merge_tokens").select("*").eq("anonymous_user_id", anonymousUserId);

      if (error) {
        throw new Error(`Failed to get merge tokens for anonymous user ${anonymousUserId}: ${error.message}`);
      }

      return (data ?? []) as TestDbMergeToken[];
    },

    getMergeTokenByToken: async (token: string): Promise<TestDbMergeToken | null> => {
      const { data, error } = await adminClient.from("merge_tokens").select("*").eq("token", token).maybeSingle();

      if (error) {
        throw new Error(`Failed to get merge token: ${error.message}`);
      }

      return data as TestDbMergeToken | null;
    },

    countRows: async (table: string, filter?: Record<string, string>): Promise<number> => {
      let query = adminClient.from(table).select("*", { count: "exact", head: true });

      if (filter) {
        for (const [key, value] of Object.entries(filter)) {
          query = query.eq(key, value);
        }
      }

      const { count, error } = await query;

      if (error) {
        throw new Error(`Failed to count rows in ${table}: ${error.message}`);
      }

      return count ?? 0;
    },
  };
}
