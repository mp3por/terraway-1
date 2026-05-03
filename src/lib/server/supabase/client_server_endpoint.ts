import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient, SetAllCookies } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export type SupabaseServerEndpointClient = ReturnType<typeof createServerClient<Database>>;

export type SupabaseServerEndpointClientResult = {
  supabase: SupabaseServerEndpointClient;
  applyCookies: (res: NextResponse) => NextResponse;
};

export class CreateSupabaseServerEndpointClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseServerEndpointClientError";
  }
}

export async function createSupabaseServerEndpointClientOrThrow(): Promise<SupabaseServerEndpointClientResult> {
  try {
    const cookieStore = await cookies();
    const cookiesToSet: Parameters<SetAllCookies>[0] = [];

    const supabase = createServerClient<Database>(process.env["NEXT_PUBLIC_SUPABASE_URL"]!, process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(newCookies) {
          // In endpoint handlers you can't "return a response" from here.
          // Collect and apply to the response you return from the handler.
          cookiesToSet.push(...newCookies);
        },
      },
    });

    function applyCookies(res: NextResponse) {
      cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      return res;
    }

    return { supabase, applyCookies };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create Supabase server endpoint client";
    throw new CreateSupabaseServerEndpointClientError(message);
  }
}

export class UnauthorizedUserServerEndpointError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedUserServerEndpointError";
  }
}
