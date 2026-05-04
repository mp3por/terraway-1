/**
 * Sign-in handler — authenticates a trader with email and password via Supabase Auth.
 */

import z from "zod";
import { type SupabaseBrowserClient } from "@client/supabase/client_browser";
import { type LoginFormData, loginFormDataSchema } from "@shared/validations/login_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type PerformSignInResult = { success: true } | { success: false; error: string };

interface PerformSignInParams {
  data: LoginFormData;
  supabase: SupabaseBrowserClient;
}

const performSignInParamsSchema = z.object({
  data: loginFormDataSchema,
  supabase: z.custom<SupabaseBrowserClient>((val) => val != null),
}) satisfies z.ZodType<PerformSignInParams>;

export async function performSignIn(parameters: PerformSignInParams): Promise<PerformSignInResult> {
  validateWithSchemaOrThrow(parameters, performSignInParamsSchema, "Invalid parameters");
  const { data, supabase } = parameters;

  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}
