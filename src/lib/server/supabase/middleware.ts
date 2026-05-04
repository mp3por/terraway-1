import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import type { Database } from "@shared/supabase/types";

export async function getSessionUser(request: NextRequest): Promise<User | null> {
  const supabase = createServerClient<Database>(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {
          // read-only — auth check only, no cookie writes needed
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function updateSession(request: NextRequest, response?: NextResponse): Promise<NextResponse> {
  let supabaseResponse = response ?? NextResponse.next({ request });

  const supabase = createServerClient<Database>(process.env["NEXT_PUBLIC_SUPABASE_URL"]!, process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        // If we received an external response (e.g. from next-intl middleware),
        // layer Supabase cookies onto it instead of creating a new NextResponse.
        if (!response) {
          supabaseResponse = NextResponse.next({ request });
        }
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
      },
    },
  });

  // Refresh the session if it exists
  // This validates the JWT and refreshes tokens if needed
  // Anonymous user creation is handled client-side to avoid race conditions
  await supabase.auth.getUser();

  return supabaseResponse;
}
