"use server";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export type SupabaseServerActionClient = ReturnType<typeof createServerClient<Database>>;

export async function createSupabaseServerActionClient(): Promise<SupabaseServerActionClient> {
  const cookieStore = await cookies();

  return createServerClient<Database>(process.env["NEXT_PUBLIC_SUPABASE_URL"]!, process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      },
    },
  });
}
