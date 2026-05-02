import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export type SupabaseBrowserClient = ReturnType<typeof createBrowserClient<Database>>;

export function createSupabaseBrowserClient(): SupabaseBrowserClient {
  return createBrowserClient<Database>(process.env["NEXT_PUBLIC_SUPABASE_URL"]!, process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}
