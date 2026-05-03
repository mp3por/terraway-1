# Engineering Decisions

This log captures engineering decisions as actionable rules. AI agents read this file during building to avoid repeating past mistakes.

Each entry is a short rule with context. Grouped by domain.

---

## Component Patterns

- **Don't use `asChild` on f_ui wrappers** — Radix `Slot` requires exactly one child, which breaks multi-element wrappers like `FButton` (icon, label, children, loading spinner). Use variant props instead (e.g. `FLink variant="outline"`). (2026-04-12)
- **Use `useSignals()` hook, not `withSignals` HOC** — The HOC adds naming indirection (`FooInner`/`Foo`), complicates testing with module-evaluation-time assertions, and wraps a single hook call for no benefit. Call `useSignals()` directly in each component. (2026-04-12)
- **Don't create thin wrappers around f_ui wrappers** — Just use the f_ui component with layout at the call site. Example: `loading.tsx` uses `FSpinner` directly with centering classes instead of a `Loader` wrapper component. (2026-04-12)

## Naming

- **Use "endpoint" for HTTP API handlers; "route" is reserved for page navigation** — Backend HTTP handlers (under `src/app/api/**`) and their supporting layers (controllers, services, repositories, Supabase client) use the `endpoint` term. The `route` term is kept only where Next.js or `next-intl` require it: the literal `route.ts` filename under `src/app/api/**`, `@shared/routes/` page-navigation builders, and `next-intl`'s `defineRouting` / `routing.ts`. The four-layer architecture is now Endpoint → Controller → Service → Repository, suffixes are `_server_endpoint` (e.g. `getProfileByIdServerEndpointRepository`), the Supabase API-context client is `SupabaseServerEndpointClient` (`createSupabaseServerEndpointClientOrThrow`, parameter name `endpointClient`), and endpoint response interfaces use the `Endpoint` infix (e.g. `RegisterEndpointResponseDataSuccess`, `RegisterEndpointResponseDataError`). This avoids overloading "route" between two unrelated concepts (HTTP handler vs. user-facing URL). (2026-05-03)

## Database & Auth

*(No entries yet)*

## Testing

*(No entries yet)*

## API & Integration

*(No entries yet)*

## Routing

- **Page routes use `next-intl`'s `defineRouting` for runtime locale handling only; `routes.ts` is the single source of truth for the route inventory** — `defineRouting` (in `src/lib/shared/routes/routing.ts`) is configured with `locales`, `defaultLocale`, and `localePrefix` only. `pathnames` is intentionally **not** configured, because the path builders in `src/lib/shared/routes/routes.ts` already enforce which routes exist and what params they need; duplicating that knowledge in `pathnames` would only add maintenance burden. Builders use a single options-object signature, return locale-less paths, and accept an optional generic `query` field. `next-intl`'s `Link`/`redirect`/`getPathname` (re-exported from `src/lib/client/i18n/navigation.ts`) inject the locale prefix at render time. Per-locale translated pathnames are deferred — when introduced, `pathnames` will be added then and `routes.ts` will return canonical keys that `next-intl` resolves per locale. (2026-05-02)
- **`routing.ts`, `routes.ts`, and `build_query_string.ts` live in `@shared/routes/`, not `@client/`** — Although they feel client-flavored, they are consumed by `src/middleware.ts` (server, edge runtime) and `src/lib/server/i18n/request.ts`. Putting them under `@client/` would either violate the import-boundary rule or force duplicating the locale config. Only the `next-intl` typed navigation (`createNavigation`) is truly client-only and lives in `@client/i18n/navigation.ts` next to `LanguageSwitcher`. (2026-05-02)
