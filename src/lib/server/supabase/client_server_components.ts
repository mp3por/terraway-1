import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export type SupabaseServerComponentClient = ReturnType<typeof createServerClient<Database>>;

export async function createSupabaseServerComponentClient(): Promise<SupabaseServerComponentClient> {
  const cookieStore = await cookies();

  return createServerClient<Database>(process.env["NEXT_PUBLIC_SUPABASE_URL"]!, process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(_cookiesToSet) {
        if (process.env.NODE_ENV === "development") {
          console.warn(
            "setAll called in Server Component client. " +
              "This is expected if Supabase needs to refresh tokens. " +
              "If you see this frequently, check that middleware is refreshing sessions properly."
          );
        }
        // No-op: Server Components can't set cookies in responses.
        // Middleware handles session refresh and cookie setting before
        // Server Components execute.
      },
    },
  });
}
