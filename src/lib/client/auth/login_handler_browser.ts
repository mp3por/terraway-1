/**
 * Login handler – orchestrates sign-in, merge token, and data merge.
 */

import z from "zod";
import { apiClient } from "@client/api/client";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import { loginFormDataSchema, type LoginFormData } from "./login_form_data_schema";
import { SupabaseBrowserClient } from "../supabase/client_browser";

export type PerformLoginResult = { success: true } | { success: false; error: string };

/**
 * Returns merge token for anonymous users, or null.
 * Best-effort: never throws; returns null on failure.
 */

interface GetMergeTokenForAnonymousParameters {
  isAnonymous: boolean;
}

const getMergeTokenForAnonymousParametersSchema = z.object({
  isAnonymous: z.boolean(),
}) satisfies z.ZodType<GetMergeTokenForAnonymousParameters>;

export async function getMergeTokenForAnonymous(parameters: GetMergeTokenForAnonymousParameters): Promise<string | null> {
  validateWithSchemaOrThrow(parameters, getMergeTokenForAnonymousParametersSchema, "Invalid parameters");
  const { isAnonymous } = parameters;
  if (!isAnonymous) return null;
  try {
    const res = await apiClient.post<{ data: { token: string } }>("/api/auth/merge-token");
    return res.data.data.token;
  } catch {
    return null;
  }
}

/**
 * Merges anonymous user data with the logged-in account using the token.
 * Best-effort: never throws; swallows errors.
 */

interface MergeDataWithTokenParameters {
  token: string;
}

const mergeDataWithTokenParametersSchema = z.object({
  token: z.string(),
}) satisfies z.ZodType<MergeDataWithTokenParameters>;

export async function mergeDataWithToken(parameters: MergeDataWithTokenParameters): Promise<void> {
  validateWithSchemaOrThrow(parameters, mergeDataWithTokenParametersSchema, "Invalid parameters");
  const { token } = parameters;
  try {
    await apiClient.post("/api/auth/merge-data", { token });
  } catch {
    // best-effort
  }
}

/**
 * Performs the full login flow: get merge token (if anonymous), sign in, merge data.
 * Returns success or error; does not throw for expected auth failures.
 */

interface PerformLoginParameters {
  data: LoginFormData;
  isAnonymous: boolean;
  supabase: SupabaseBrowserClient;
}

const performLoginParametersSchema = z.object({
  data: loginFormDataSchema,
  isAnonymous: z.boolean(),
  supabase: z.custom<SupabaseBrowserClient>((val) => val != null),
}) satisfies z.ZodType<PerformLoginParameters>;

export async function performLogin(parameters: PerformLoginParameters): Promise<PerformLoginResult> {
  validateWithSchemaOrThrow(parameters, performLoginParametersSchema, "Invalid parameters");
  const { data, isAnonymous, supabase } = parameters;

  const mergeToken = await getMergeTokenForAnonymous({ isAnonymous });

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });

  if (signInError) {
    return { success: false, error: signInError.message };
  }

  if (mergeToken) {
    try {
      await mergeDataWithToken({ token: mergeToken });
    } catch {
      // best-effort
    }
  }

  return { success: true };
}
