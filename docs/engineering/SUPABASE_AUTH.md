# Supabase Auth — Discovery Notes

These are notes from a previous Supabase + Next.js (App Router) project: the two auth models we evaluated, the gotchas we hit, and the patterns that worked. They are descriptive, not prescriptive — this codebase has not yet committed to either model. Read this before designing auth so you don't re-derive the same lessons.

For tactical Supabase patterns (RLS, migrations, storage), see the `supabase-patterns` skill. For backend endpoint/controller/service conventions, see [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md).

---

## When to read this

Read this before:

- Choosing an auth model for a new feature area.
- Creating or modifying middleware.
- Creating or modifying an auth provider on the client.
- Implementing sign-in, sign-out, registration, or password-reset flows.
- Adding anonymous-user support.
- Implementing a data-merge flow between anonymous and registered users.
- Writing tests that involve authenticated or anonymous sessions.

The two models below are mutually exclusive. Pick one per app. Mixing them — for example, doing client-side anonymous bootstrap on top of a standard guarded setup — produces race conditions that are very hard to debug.

---

## Two auth models

### Standard guarded auth

Some routes require authentication; others are public. Unauthenticated users see anonymous UI on public routes and are redirected to sign-in when they reach a protected route. There is no anonymous user object — `user` is `AuthUser | null` in the client.

**Fits**: marketing sites, B2B dashboards, apps where unauthenticated browsing requires no per-user state (no cart, no draft, no preferences).

### Anonymous-everywhere

Every visitor is a user from the first request. New visitors are signed in anonymously by the server before the page renders. When they register or log in, their anonymous data is merged into the registered account. There is no `null` user state in the application — `user` is always `AuthUser` (anonymous or registered).

**Fits**: marketplaces, e-commerce, apps where a visitor accumulates per-user state (cart, wishlist, draft order, configuration) before they decide to sign up.

### Decision matrix

| Concern | Standard | Anonymous-everywhere |
|---------|----------|---------------------|
| Per-visitor state preservation | Manual (localStorage, cookies) | Built-in (every visitor has a user row) |
| First-paint latency on cold visit | Fast | +50–200ms (server creates anon user) |
| Auth-related code in components | Many `if (user)` branches | Few; user always exists |
| Sign-out flow | Clear cookies, redirect | Server replaces session with new anon |
| Database row growth | One row per registered user | One row per visitor (mitigated by cleanup) |
| Test infrastructure | Authenticated + unauthenticated helpers | Adds anonymous helpers and merge helpers |
| OAuth integration | Standard | Requires merge step after OAuth callback |
| RLS policy complexity | Policies for `authenticated` only | Policies must consider `is_anonymous = true` |
| SEO / public pages | Trivial | Trivial (anon users don't affect static rendering) |

If the product genuinely needs per-visitor state, choose anonymous-everywhere — emulating it with localStorage is more brittle in practice. If the product is content + auth-gated features only, choose standard — the anonymous overhead is wasted.

---

## Standard guarded auth

### The model

- `userSig` (or equivalent) is `AuthUser | null`.
- Public routes render with or without a user.
- Protected routes redirect to sign-in if there is no user.
- Sign-in establishes a session; sign-out clears it.

### Architecture

```
Request → Middleware (session refresh) → RSC reads cookies →
  if protected route and no user: redirect to /sign-in
  else: render with user (or null)
Browser hydrates → AuthProvider exposes userSig
```

The server is authoritative for "is there a user?" The client mirrors the server's view via cookies.

### How: middleware (session refresh + cookie wiring)

Middleware refreshes the Supabase session on every page request. It does **not** create users.

The cookie wiring is the only subtle part. `@supabase/ssr` requires both the request and the response cookies to be mutated when the session changes (e.g. token refresh), so the same request's RSC sees the new cookies and the browser receives them on the response.

```ts
// src/lib/server/supabase/middleware.ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export async function updateSession(
  request: NextRequest,
  response?: NextResponse
): Promise<NextResponse> {
  let supabaseResponse = response ?? NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // (A) Mutate request cookies so the same request's RSC reads them.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          if (!response) {
            supabaseResponse = NextResponse.next({ request });
          }
          // (B) Mutate response cookies so the browser stores them.
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session if it exists. Does not create users.
  await supabase.auth.getUser();

  return supabaseResponse;
}
```

**Matcher config** — middleware should run on page routes only:

```ts
// src/middleware.ts
export const config = {
  matcher: [
    // Exclude API endpoints (they handle their own auth), static assets,
    // images, and well-known public files.
    "/((?!api|_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

### How: AuthProvider

`AuthProvider` initialises `userSig` from the session and subscribes to auth changes. It does **not** create users — it only reflects what the server set.

```ts
// Sketch — adapt to project conventions.
const { data } = await supabase.auth.getUser();
userSig.value = data.user ? authUserFromAuth(data.user) : null;

supabase.auth.onAuthStateChange((_event, session) => {
  userSig.value = session?.user ? authUserFromAuth(session.user) : null;
});
```

Components that depend on the user check for `null` and either render an anonymous UI variant or redirect.

### How: protected routes

Server-side guard in the layout or page. Reading `cookies()` forces dynamic rendering, which is required so middleware-set cookies actually take effect.

```ts
// src/app/[locale]/(protected)/layout.tsx
import { redirect } from "next/navigation";
import { createSupabaseServerComponentClient } from "@server/supabase/client_server_components";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerComponentClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/sign-in");
  }
  return <>{children}</>;
}
```

### How: sign-in

A browser service calls `supabase.auth.signInWithPassword` (or the OAuth equivalent), then navigates to the post-login destination. The component shows loading and error states.

```ts
// src/lib/client/auth/sign_in_handler_browser.ts
export async function performSignIn(parameters: {
  data: SignInFormData;
  supabase: SupabaseBrowserClient;
}): Promise<{ success: true } | { success: false; error: string }> {
  validateWithSchemaOrThrow(parameters, performSignInParametersSchema, "Invalid parameters");
  const { data, supabase } = parameters;

  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
}
```

### How: sign-out

Sign-out is simple: clear the session, navigate to a public page.

```ts
// src/lib/client/auth/sign_out_handler_browser.ts
export async function performSignOut(parameters: {
  supabase: SupabaseBrowserClient;
  router: AppRouterInstance;
  homeHref: string;
}): Promise<void> {
  validateWithSchemaOrThrow(parameters, performSignOutParametersSchema, "Invalid parameters");
  const { supabase, router, homeHref } = parameters;

  // Navigate first so the protected page unmounts before the auth state
  // change propagates and triggers re-renders / guard redirects.
  router.replace(homeHref);
  await supabase.auth.signOut();
}
```

The "navigate first" order matters: if the user is currently on a protected page, navigating after sign-out can race with the protected layout's guard, which sees `null` user and redirects, potentially overriding the intended destination.

### Gotchas

1. **Cookie wiring** — Both `request.cookies.set` and `response.cookies.set` must be called inside `setAll`. Skipping either breaks session refresh: the RSC sees stale cookies, or the browser does.

2. **Static rendering** — Pages that don't read `cookies()` or `headers()` may be statically rendered, in which case middleware-set cookies have no effect on the served HTML. For any page that depends on the user, ensure dynamic rendering by reading cookies in the layout (e.g. via `createSupabaseServerComponentClient`).

3. **Sign-out race** — Always navigate to a public page before awaiting `signOut()`. The protected layout's guard runs on every render and may interfere otherwise.

4. **Matcher** — Excluding `api` is essential. API endpoints manage their own auth via `createSupabaseServerEndpointClient`. Running middleware on them duplicates work and can rewrite cookies unexpectedly.

5. **`getUser()` errors** — Treat `error` separate from `user === null`. An error means Supabase is unreachable or the refresh token is invalid; null with no error means there is genuinely no session.

---

## Anonymous-everywhere

### The invariant

> **There is always a user — anonymous or registered.**

This invariant simplifies the entire frontend. No `if (user)` checks, no "null user" UI states, no separate "logged-out" experience. The user might be anonymous, but they exist.

The invariant must hold **at the system level**, not just in client signals. Cookie state, server view, and client signals must always agree. The only correct way to maintain this is to make the **server** responsible for ensuring a user exists on every request that needs one.

### Architecture

```
Request → Middleware (session refresh OR signInAnonymously) →
  RSC reads cookies → user is guaranteed non-null → render
Browser hydrates → AuthProvider exposes userSig (always non-null)
```

The server-side bootstrap is what makes the invariant hold. Client-side bootstrap (calling `signInAnonymously` from `AuthProvider`) creates a window where the cookie says "no user" but signals say "registered user," producing race conditions during sign-out and other transitions. Don't do it.

### How: middleware (session refresh + anon bootstrap)

The middleware extends the standard pattern with one addition: if there is no user after `getUser()`, sign in anonymously. The same `setAll` cookie callback flows the new anonymous session into both the request and response.

```ts
// src/lib/server/supabase/middleware.ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@shared/supabase/types";

export async function updateSession(
  request: NextRequest,
  response?: NextResponse
): Promise<NextResponse> {
  let supabaseResponse = response ?? NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          if (!response) {
            supabaseResponse = NextResponse.next({ request });
          }
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // 1. Refresh the existing session, or learn there isn't one.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // 2. Bootstrap an anonymous user only if there is genuinely no user
  //    AND no error from Supabase. An error means Supabase is unreachable
  //    or the refresh token is invalid; in that case, do not flood the
  //    auth.users table with anonymous rows on every retry.
  if (!user && !error) {
    await supabase.auth.signInAnonymously();
  }

  return supabaseResponse;
}
```

After this middleware runs, every page-route request has a valid session. The RSC reads cookies, calls `getUser()`, and gets a non-null user.

The matcher config is the same as for standard auth.

### How: AuthProvider

`AuthProvider` reads the session on mount, populates `userSig`, and subscribes to changes. It **never** creates users itself — that is the server's job.

```ts
// Sketch
const { data, error } = await supabase.auth.getUser();
if (error || !data.user) {
  // The server should have ensured a user exists. If we reach here, the
  // server is misconfigured or unreachable. Show an error state.
  setError("Auth bootstrap failed");
  return;
}
userSig.value = authUserFromAuth(data.user);

supabase.auth.onAuthStateChange((_event, session) => {
  if (!session?.user) {
    // The user signed out. The next request will bootstrap a new anon
    // user via middleware. Do not re-create here.
    return;
  }
  userSig.value = authUserFromAuth(session.user);
});
```

Components can rely on `userSig.value` being non-null (after `isReady`). They check `userSig.value.isAnonymous` to decide whether to show registered-only UI.

### How: protected routes

There is no "redirect if not signed in" redirect. Every visitor has a user. Routes that require a **registered** (non-anonymous) user check `user.isAnonymous`:

```ts
// src/app/[locale]/(registered-only)/layout.tsx
import { redirect } from "next/navigation";
import { createSupabaseServerComponentClient } from "@server/supabase/client_server_components";

export default async function RegisteredOnlyLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerComponentClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || data.user.is_anonymous) {
    redirect("/sign-in");
  }
  return <>{children}</>;
}
```

The corresponding server-side helper for the service layer (e.g. `userIsNotAnonymousOrThrow`) enforces the same check at the API boundary.

### How: sign-in

When an anonymous user signs in or registers, their anonymous-side state must transfer to the target account. This is the **merge-data flow**, documented in detail in the next section. The sign-in handler does three things, in this order:

1. Issue a merge token (while still anonymous, proving ownership of the anonymous session).
2. Sign in (which replaces the session in cookies).
3. Redeem the merge token to merge anonymous data into the now-authenticated account.

```ts
// Sketch
export async function performSignIn(parameters: {
  data: SignInFormData;
  isAnonymous: boolean;
  supabase: SupabaseBrowserClient;
}): Promise<{ success: true } | { success: false; error: string }> {
  validateWithSchemaOrThrow(parameters, performSignInParametersSchema, "Invalid parameters");
  const { data, isAnonymous, supabase } = parameters;

  // 1. Issue merge token (best-effort — never block sign-in on this).
  const mergeToken = isAnonymous ? await issueMergeToken() : null;

  // 2. Sign in.
  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });
  if (error) return { success: false, error: error.message };

  // 3. Redeem merge token (best-effort — sign-in already succeeded).
  if (mergeToken) await redeemMergeToken({ token: mergeToken });

  return { success: true };
}
```

### How: sign-out

The cleanest implementation is **server-side atomic sign-out**: a route handler that signs out the current user and signs in a new anonymous user in the same request, returning the new session via cookies.

```ts
// src/app/api/auth/sign-out/route.ts (sketch)
export async function POST() {
  const { supabase, applyCookies } = await createSupabaseServerEndpointClientOrThrow();
  await supabase.auth.signOut();
  await supabase.auth.signInAnonymously();
  return applyCookies(jsonOk({ success: true }));
}
```

The client calls this endpoint, then navigates. There is no race because the server-side transition is atomic — the response carries cookies for the new anonymous session, and the next page load already has a valid (anonymous) user.

```ts
// src/lib/client/auth/sign_out_handler_browser.ts
export async function performSignOut(parameters: {
  router: AppRouterInstance;
  homeHref: string;
}): Promise<void> {
  validateWithSchemaOrThrow(parameters, performSignOutParametersSchema, "Invalid parameters");
  const { router, homeHref } = parameters;

  await apiClient.post("/api/auth/sign-out");
  router.replace(homeHref);
  router.refresh(); // ensure RSCs re-render with the new anonymous session
}
```

Alternative: client calls `supabase.auth.signOut()` and navigates to a public page. The next request to that page goes through middleware, which sees no user and bootstraps an anonymous one. This works but adds one extra round-trip and briefly leaves the client without a user. The server-side atomic version is preferred.

### Gotchas

1. **Cookie wiring** — Same as standard. Both `request.cookies` and `response.cookies` must be mutated in `setAll`. The Supabase SDK calls `setAll` internally during `signInAnonymously`, so the wiring must be correct for the bootstrap to flow through.

2. **`getUser()` returning null without an error vs. with an error** — Only bootstrap when `user === null && error === null`. An error means Supabase is down or the refresh token is invalid. Bootstrapping on every error during a Supabase outage will create thousands of orphan users.

3. **Refresh-token expiry** — When a registered user's refresh token expires, `getUser()` returns null with an error. The user is not "no user, create anon" — they're "session expired, the client should re-authenticate." Letting the bootstrap path run here would silently downgrade them to an anonymous user. The error check above handles this.

4. **Matcher config** — Exclude `api`, `_next/static`, `_next/image`, and image extensions. Prefetches and RSC payload requests **do** go through middleware on page routes — that is fine; they reuse or create the same session.

5. **First-paint latency** — `signInAnonymously` adds 50–200ms to the first request from a new visitor. Subsequent requests reuse the cookie. For most apps, this is invisible. If it isn't, consider deferring bootstrap to the first request that actually needs a user — but accept that this complicates the model.

6. **Bots and crawlers** — Every bot hit creates an anonymous user. For a public-facing app, this can mean tens of thousands of bot-created rows per day. Mitigations:
   - Run a periodic cleanup job that deletes anonymous users with no activity older than N days. Cascade to `merge_tokens` and any per-user data.
   - Optionally detect bot user-agents in middleware and skip bootstrap for them. This trades correctness (the bot has no user) for cost.

7. **Static rendering** — Cached HTML doesn't see middleware cookies. Any page that depends on the user must be dynamically rendered. Reading cookies in the root layout forces dynamic rendering for everything underneath.

8. **Concurrent first requests** — A browser opening two tabs to a cold site produces two parallel middleware runs, each creating an anonymous user. The browser keeps the cookies from the response that arrives last; the other anonymous user is orphaned. Rare and usually accepted; cleanup handles it.

9. **RLS policies must consider `is_anonymous`** — Tables that contain user-owned state must decide whether anonymous users can read or write to them. The default in Supabase is that `authenticated` covers both. If the policy intent is "registered users only," check `(select auth.jwt() ->> 'is_anonymous')::boolean is not true` (or use a helper).

10. **OAuth flows** — OAuth sign-in cannot interleave a merge-token issue between "click button" and "session updated" because the user is redirected to the provider. Solve this by issuing the merge token before the redirect (store it in `redirectTo` query, in `localStorage`, or as a short-lived signed cookie) and redeeming it on the callback page after the session is established.

---

## Merge-data flow (required when using anonymous-everywhere)

When an anonymous user signs in or registers, their anonymous-side state (cart, drafts, profile fields, preferences) must transfer to the target account. Without a merge step, the state is silently lost.

This section describes the **server-issued merge token pattern** — the only secure approach.

### Why a server-issued token

Naive approaches fail:

- **Client tells the server "merge user X into user Y"**: trivially exploitable. Any signed-in user could merge any anonymous user's data into themselves.
- **Client passes the anonymous user's session token**: leaks anonymous credentials and is hard to scope to a single merge.
- **Server merges based on session history alone**: there is no reliable way to prove the registered user *was* the anonymous user.

The correct pattern: the server issues a one-time, time-limited token to the anonymous user *while they are still anonymous*. That issuance proves the anonymous user controls the session at issue time. After sign-in, the registered user redeems the token, and the server uses the stored `anonymous_user_id` to perform the merge with full authority.

### Database schema

```sql
create table public.merge_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  anonymous_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes')
);

create index idx_merge_tokens_token on public.merge_tokens(token);
create index idx_merge_tokens_expires on public.merge_tokens(expires_at);

-- RLS enabled with NO policies — only service_role can access.
-- This is intentional: merge tokens must never be readable from the client.
alter table public.merge_tokens enable row level security;

-- Periodic cleanup of expired tokens.
create or replace function public.cleanup_expired_merge_tokens()
returns void as $$
begin
  delete from public.merge_tokens where expires_at < now();
end;
$$ language plpgsql security definer;
```

Key properties:

- **Token is opaque** — a 64-character hex string generated server-side with a CSPRNG.
- **Single-use** — the redemption step deletes the row.
- **Time-limited** — 10 minutes is a reasonable default; long enough to handle slow networks and OAuth round-trips, short enough that a leaked token is mostly worthless.
- **No client access** — RLS with no policies means only `service_role` (server-side) can read or write. The client never sees `merge_tokens`.
- **FK cascade** — when an anonymous user is deleted (cleanup or merge), their tokens disappear automatically.

### The full sequence

```
Anonymous user clicks "Sign in" or "Register"
            ↓
[1] Client: POST /api/auth/merge-token
            ↓
    Server: verify caller is anonymous → generate token →
            insert into merge_tokens with anonymous_user_id →
            return token
            ↓
[2] Client: signInWithPassword (or register) — session now belongs to target user
            ↓
[3] Client: POST /api/auth/merge-data { token }
            ↓
    Server: verify caller is now non-anonymous →
            look up token → verify not expired →
            verify token.anonymous_user_id !== current user.id →
            merge anonymous user's data into target user (domain-specific) →
            delete token →
            delete anonymous user (cleanup) →
            return { merged: true | false }
```

**Order matters**:

- Token must be issued **before** sign-in. After sign-in, the anonymous session is gone; the server can no longer prove the caller was the anonymous user.
- Merge must happen **after** sign-in. The target user must exist and the session must be the target's.

**Best-effort on the client**: the merge step should not block the user. If issuing the token fails, sign-in still proceeds (the user just doesn't get their anonymous data). If the merge call fails after sign-in, the user is still signed in — log the error, optionally retry, but don't show an error that says "sign-in failed."

### Endpoints

Two endpoints, both standard four-layer (endpoint → controller → service → repository):

- `POST /api/auth/merge-token` — verifies anonymous, issues token. Returns `{ token: string }`.
- `POST /api/auth/merge-data` — accepts `{ token }`, verifies non-anonymous, performs merge. Returns `{ merged: boolean }`.

The service that performs the merge needs both an endpoint-scoped client (to read/write the target user's data under RLS) and an admin client (to read `merge_tokens`, which is service-role only, and to delete the anonymous user via the admin API).

### Domain-specific merge logic

The token + redemption mechanism is universal. **What** to merge is application-specific. Common patterns:

- **Profile fields**: copy fields the target doesn't have. E.g. `if anon.fullName && !target.fullName: target.fullName = anon.fullName`. Never overwrite — the target's choices win.
- **Cart / basket items**: append anonymous items to the target's cart, deduplicating by product ID.
- **Drafts**: transfer ownership by updating the `user_id` foreign key on draft rows.
- **Preferences**: prefer the target's existing preferences; copy anonymous-only fields if the target doesn't have them.
- **History / events**: usually not merged — they belong to the anonymous identity that produced them. If needed, copy with a marker indicating origin.

The merge service should fail-soft: if any individual sub-merge fails (e.g. one cart item violates a constraint), log and continue. Do not roll back the entire merge over one bad row.

### Open issues to handle

- **OAuth flows** — Issue the merge token before redirecting to the provider. Persist it where the callback can retrieve it (signed cookie or `redirectTo` query). Redeem it on the callback page after the session is established.
- **Concurrent merges** — A user signing in from two tabs simultaneously could trigger two merges. Mitigations: (1) the token is single-use, so only the first redemption succeeds; (2) make the merge service idempotent so double-redemption is safe; (3) if needed, take an advisory lock on the target user ID for the duration of the merge.
- **Failed merges** — If the merge service crashes mid-way, the anonymous user is partially merged. Run merges in a single transaction where possible. Where not (e.g. when calling Supabase admin APIs), use compensating actions and log enough to recover manually.

---

## Testing helpers

Tests must exercise the auth flow without manual UI interaction for setup. The helpers below are **required** for each model. Specify them as part of the test infrastructure before writing auth-dependent feature tests.

### Required for both models

- `createTestUser({ adminClient, password? }) → { user, cleanup }` — Creates a confirmed registered user via `auth.admin.createUser` with `email_confirm: true`. Returns the user details and a cleanup function that removes all associated data via the `deleteUser` admin service.
- `createAuthenticatedApiClient({ user }) → ApiClient` — Signs the user in, extracts the session, encodes it as cookies in the format `@supabase/ssr` expects, and returns an HTTP client that sends those cookies on every request. Used for API integration tests.
- `loginViaUi(page, { email, password, locale }) → void` — Navigates to the sign-in page in Playwright, fills the form, submits, and waits for the post-login route. Used for E2E tests.
- `createTestAdminClient() → SupabaseAdminClient` — Returns an admin (service-role) Supabase client pointed at the isolated test instance.

### Additional for anonymous-everywhere

- `createAnonymousTestSession({ adminClient }) → { user, cookieHeader, cleanup }` — Creates an anonymous user via `auth.admin.createUser({ ..., user_metadata: { is_anonymous: true } })` (or by calling `signInAnonymously` against the test instance), packages the session as cookies, and returns a cleanup function. Used for API integration tests that need to start from an anonymous state.
- `visitAsAnonymous(page, { locale }) → void` — Navigates Playwright to a public page that triggers the middleware bootstrap. Returns once the page has hydrated with an anonymous user. Used for E2E tests that exercise the anon-to-registered flow.
- `assertSessionIsAnonymous(page) → Promise<void>` — Reads the current session from the page (via `data-testid` on a debug indicator, or by interrogating cookies) and asserts that the user is anonymous. Used to verify sign-out correctly produces a fresh anonymous session.
- `assertUserChanged(page, { previousUserId }) → Promise<void>` — Asserts that the current session belongs to a different user than `previousUserId`. Used to verify sign-out, sign-in, and merge transitions.
- `performMergeFlow({ page, adminClient, registeredUser, locale }) → void` — Orchestrates a full merge flow: starts anonymous, accumulates state, signs in as the registered user, asserts the merge completed. Used for high-level integration tests of the merge feature.
- `cleanupAnonymousUsers({ adminClient, olderThanMinutes }) → void` — Deletes anonymous users older than the given threshold. Run at suite-end to prevent test-instance row growth across runs.

### Test isolation considerations

- **Per-test user creation** — Every test creates its own users (registered and anonymous) with unique identifiers. Tests must not share users across runs.
- **Anonymous user accumulation** — Each test that exercises anonymous flow creates anonymous users. Without cleanup, the test instance grows unbounded. Strategies:
  - Per-test cleanup of created anonymous users (preferred).
  - Suite-end batch cleanup via `cleanupAnonymousUsers` (acceptable for integration tests).
- **Parallel execution** — Tests run in parallel. Each must own its users; none may rely on a global "current user" state.
- **Test instance reset** — A full reset (`supabase db reset --workdir supabase-test/`) is acceptable for the isolated test instance and clears all accumulated users. Never run reset against dev or production.
- **Cookie domain** — When tests construct cookies manually (for API integration tests), the cookie name format is `sb-{hostname-first-part}-auth-token`. Ensure the test instance's URL produces a valid cookie name and that the test app accepts it.

---

## Cross-references

- [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md) — Four-layer architecture (endpoint → controller → service → repository) used by all auth API endpoints.
- [CODING_STANDARDS_FRONT_END.md](./CODING_STANDARDS_FRONT_END.md) — Component–Service architecture used by sign-in/sign-out browser services.
- [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md) — Zod validation, parameter schemas, error handling.
- [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) — Three-layer coverage model and the role of E2E and API integration tests.
- `supabase-patterns` skill — RLS policy authoring, migration conventions, storage setup.
- `endpoint-layer` skill — Endpoint handler patterns including `applyCookies` wrapping.
- `service-layer` skill — Service patterns for both `_server_endpoint` and `_admin` services.
