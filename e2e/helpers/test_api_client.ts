/**
 * Test API Client
 *
 * Creates an authenticated HTTP client for calling the Next.js API routes
 * running on the test app (port 3001).
 *
 * Authentication works by:
 * 1. Signing in with the Supabase JS client against the test instance
 * 2. Extracting the session (access_token, refresh_token)
 * 3. Encoding them as cookies in the format @supabase/ssr expects
 *
 * Cookie format: sb-{hostname-first-part}-auth-token
 * For http://127.0.0.1:54331, the cookie name is "sb-127-auth-token"
 * The value is base64url-encoded JSON of the session object.
 */

import { createClient } from "@supabase/supabase-js";
import type { TestUser } from "./test_user";

const TEST_APP_BASE_URL = process.env["NEXT_PUBLIC_APP_URL"] || "http://localhost:3001";
const TEST_SUPABASE_URL = process.env["NEXT_PUBLIC_SUPABASE_URL"] || "http://127.0.0.1:54331";
const TEST_SUPABASE_PUBLISHABLE_KEY = process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] || "";

/**
 * Derives the Supabase cookie name from the URL.
 * Matches the logic in @supabase/supabase-js:
 *   `sb-${new URL(url).hostname.split(".")[0]}-auth-token`
 */
function getSupabaseCookieName(supabaseUrl: string): string {
  const hostname = new URL(supabaseUrl).hostname;
  const firstPart = hostname.split(".")[0];
  return `sb-${firstPart}-auth-token`;
}

/**
 * Base64url-encodes a string (no padding).
 */
function base64UrlEncode(str: string): string {
  return Buffer.from(str, "utf-8").toString("base64url");
}

export type AuthenticatedFetchOptions = {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
};

export type AuthenticatedApiClient = {
  get: (path: string) => Promise<Response>;
  post: (path: string, body?: unknown) => Promise<Response>;
  put: (path: string, body?: unknown) => Promise<Response>;
  delete: (path: string) => Promise<Response>;
  /** Send a raw request with custom options */
  fetch: (path: string, options?: AuthenticatedFetchOptions) => Promise<Response>;
  /** The auth cookie string for manual use */
  cookieHeader: string;
};

/**
 * Signs in a test user and returns an authenticated API client that sends
 * requests with the correct Supabase auth cookies.
 */
export async function createAuthenticatedApiClient(params: { user: TestUser }): Promise<AuthenticatedApiClient> {
  const { user } = params;

  // Create a throwaway Supabase client to sign in and get session tokens
  const supabase = createClient(TEST_SUPABASE_URL, TEST_SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });

  if (error) {
    throw new Error(`Failed to sign in test user ${user.email}: ${error.message}`);
  }

  if (!data.session) {
    throw new Error(`No session returned for test user ${user.email}`);
  }

  // Build the cookie value in the format @supabase/ssr expects
  // The session is stored as base64url-encoded JSON with prefix "base64-"
  const sessionJson = JSON.stringify(data.session);
  const encoded = base64UrlEncode(sessionJson);
  const cookieName = getSupabaseCookieName(TEST_SUPABASE_URL);

  // @supabase/ssr v0.8.x uses "base64-<base64url data>" encoding (no length component)
  const cookieValue = `base64-${encoded}`;
  const cookieHeader = `${cookieName}=${cookieValue}`;

  const makeFetch = (path: string, options: AuthenticatedFetchOptions = {}): Promise<Response> => {
    const url = `${TEST_APP_BASE_URL}${path}`;
    const headers: Record<string, string> = {
      Cookie: cookieHeader,
      ...options.headers,
    };

    if (options.body !== undefined && options.body !== null) {
      headers["Content-Type"] = "application/json";
    }

    return fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined && options.body !== null ? JSON.stringify(options.body) : null,
      redirect: "manual",
    });
  };

  return {
    get: (path: string) => makeFetch(path, { method: "GET" }),
    post: (path: string, body?: unknown) => makeFetch(path, { method: "POST", body }),
    put: (path: string, body?: unknown) => makeFetch(path, { method: "PUT", body }),
    delete: (path: string) => makeFetch(path, { method: "DELETE" }),
    fetch: makeFetch,
    cookieHeader,
  };
}

/**
 * Creates an unauthenticated API client (no cookies).
 * Useful for testing endpoints that should reject unauthenticated requests.
 */
export function createUnauthenticatedApiClient(): Pick<AuthenticatedApiClient, "get" | "post" | "put" | "delete" | "fetch"> {
  const makeFetch = (path: string, options: AuthenticatedFetchOptions = {}): Promise<Response> => {
    const url = `${TEST_APP_BASE_URL}${path}`;
    const headers: Record<string, string> = {
      ...options.headers,
    };

    if (options.body !== undefined && options.body !== null) {
      headers["Content-Type"] = "application/json";
    }

    return fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined && options.body !== null ? JSON.stringify(options.body) : null,
      redirect: "manual",
    });
  };

  return {
    get: (path: string) => makeFetch(path, { method: "GET" }),
    post: (path: string, body?: unknown) => makeFetch(path, { method: "POST", body }),
    put: (path: string, body?: unknown) => makeFetch(path, { method: "PUT", body }),
    delete: (path: string) => makeFetch(path, { method: "DELETE" }),
    fetch: makeFetch,
  };
}
