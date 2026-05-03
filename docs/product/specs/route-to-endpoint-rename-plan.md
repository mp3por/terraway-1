# Plan: Rename "route" → "endpoint" for the API layer

## Status: pending

## Goal

Disambiguate the term "route" between (a) page-navigation routes (`@shared/routes/*`, `next-intl`) and (b) HTTP API handlers. After this change:

- **Route** = page navigation (FE)
- **Endpoint** = HTTP API handler (the `route.ts` file under `src/app/api/**`)

## Scope and non-goals

### In scope (terminology change)

- The skill that governs API handlers (`route-layer` → `endpoint-layer`)
- The skills index in `AGENTS.md`
- Backend standards doc sections describing the HTTP boundary layer
- Any prose in other docs that conflates API "routes" with page "routes"
- The Supabase server-endpoint client and related types/errors/file path (added in Step 9 — see "Open decisions deferred" below, decided yes)
- The `_server_route` file/function suffix in repository/service/provider/controller naming conventions (currently appears only in docs/skills; no src files use it yet)

### Out of scope (intentionally NOT renamed)

The literal Next.js filename `route.ts` stays as-is because it is a framework convention:

- `route.ts` (Next.js convention — the on-disk endpoint file name)
- The `@shared/routes/*` directory and `routes.ts` page-navigation builder
- Type-safe endpoint registry mirroring `routes.ts` (separate plan)

## Conventions

- **Phrase**: "the api endpoint layer"
- **File reference**: "the endpoint file (`route.ts`)"
- **Response interface naming**: include `Endpoint` in the name — e.g. `GetProfileEndpointResponseDataSuccess`, `GetProfileEndpointResponseDataError`

---

## Step 1 — Skill rename and rewrite

**Status: done**

### Acceptance criteria

- [ ] Directory `.opencode/skills/route-layer/` renamed to `.opencode/skills/endpoint-layer/`
- [ ] Frontmatter `name: route-layer` → `name: endpoint-layer`
- [ ] Frontmatter description: "API route handlers" → "API endpoint handlers"
- [ ] Title `# Route Layer Patterns` → `# Endpoint Layer Patterns`
- [ ] Cross-ref `§ Route Handler Pattern` → `§ Endpoint Pattern`
- [ ] Section headings updated:
  - "Route implementation" → "Endpoint implementation"
  - "No tests for routes" → "No tests for endpoints"
  - "Two route patterns" → "Two endpoint patterns"
  - "Standard route template" → "Standard endpoint template"
  - "Admin/cron route template" → "Admin/cron endpoint template"
- [ ] Body prose updated:
  - "Routes are thin HTTP boundary functions" → "Endpoints are thin HTTP boundary functions"
  - "Route logic is minimal" → "Endpoint logic is minimal"
  - "A single route file can export multiple HTTP methods" → "A single endpoint file can export multiple HTTP methods"
- [ ] Response interface naming convention adds "Endpoint" in the name:
  - `VerbEntityResponseDataSuccess` → `VerbEntityEndpointResponseDataSuccess`
  - `VerbEntityResponseDataError` → `VerbEntityEndpointResponseDataError`
  - All four code example blocks updated: `GetEntityEndpointResponseDataSuccess`, `GetEntityEndpointResponseDataError`, `CreateEntityEndpointResponseDataSuccess`, `PutEntityEndpointResponseDataSuccess`, `PutEntityEndpointResponseDataError`, `CleanupEntityEndpointResponseDataSuccess`, `CleanupEntityEndpointResponseDataError`
- [ ] Key rules section updated: "routes are thin" → "endpoints are thin"; "Admin routes validate" → "Admin endpoints validate"
- [ ] Kept unchanged: `applyCookies`, `errorToStatus`, `jsonOk`, `jsonFail`, `ApiOk`, `ApiErr`, `NextRequest`, `request.json()`, `GET`/`POST`/`PUT`/`DELETE`
- [ ] Note: `routeClient` / `SupabaseServerRouteClient` / `createSupabaseServerRouteClientOrThrow` / `routeClientResult` / `SupabaseServerRouteClientResult` are renamed to `endpointClient` / `SupabaseServerEndpointClient` / `createSupabaseServerEndpointClientOrThrow` / `endpointClientResult` / `SupabaseServerEndpointClientResult` in **Step 9**. Do this rename in lockstep across the skill so step 1 and step 9 leave the docs internally consistent.

### Verify

Read the new SKILL.md end-to-end. Grep `.opencode/skills/endpoint-layer/SKILL.md` for `\broute\b` and confirm every remaining hit is intentional (Supabase variable name or Next.js filename).

---

## Step 2 — `AGENTS.md`

**Status: done**

### Acceptance criteria

- [ ] Skills index table row `| API route handlers | route-layer |` → `| API endpoint handlers | endpoint-layer |`

### Verify

Grep `AGENTS.md` for `route-layer` (should be zero matches) and `endpoint-layer` (should match).

---

## Step 3 — `docs/engineering/CODING_STANDARDS_BACK_END.md`

**Status: done**

### Acceptance criteria

- [ ] § Four-Layer Architecture: `**Route**` bullet → `**Endpoint**` bullet; "keeps routes thin and focused on translation" → "keeps endpoints thin and focused on translation"; "centralizes error handling at the route level" → "...at the endpoint level"
- [ ] § Throw-Based Error Handling: "The route wraps the controller call" → "The endpoint wraps the controller call"; "centralizes error_to_status mapping at the route level" → "...at the endpoint level"
- [ ] § Validation (Defense in Depth): "Route validates with Zod" → "Endpoint validates with Zod"
- [ ] § Supabase Client Injection: "The route or controller creates the client(s)" → "The endpoint or controller creates the client(s)"
- [ ] § API Response Types: "Routes convert domain → API" → "Endpoints convert domain → API"
- [ ] § Route Handler Pattern heading → § Endpoint Pattern (and bullet "for no-body routes" → "for no-body endpoints")
- [ ] § Supabase Client Helpers: "remain for routes not yet migrated" → "remain for endpoints not yet migrated"
- [ ] § Naming Conventions: "Controllers: Coupled to the route. Route name is acceptable" → "Coupled to the endpoint. Endpoint name is acceptable"
- [ ] § Repository Client Type Suffix table: "Server-side route handlers (API routes)" → "Server-side endpoint handlers (API endpoints)"; "(route handlers)" annotation → "(endpoint handlers)"
- [ ] § Provider Client Type Suffix table: same edits as Repository
- [ ] § Service Client Type Suffix table: "Route handlers (API routes)" → "Endpoint handlers (API endpoints)"; "Services invoked from controllers with routeClient" → "Services invoked from controllers with endpointClient"; "(route handlers)" annotation → "(endpoint handlers)"
- [ ] § Data Flow Mermaid: `Route[Route]` → `Endpoint[Endpoint]`; `Controller -->|data| Route` → `Controller -->|data| Endpoint`; `Route -->|jsonOk/jsonFail| Client` → `Endpoint -->|jsonOk/jsonFail| Client`

### Verify

Grep this file for `Route Handler Pattern` (should be zero matches), `\bthe route\b` (each remaining hit must be intentional — variable references only).

---

## Step 4 — `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md`

**Status: done**

### Acceptance criteria

- [ ] § Errors: "the route maps errors to HTTP status" → "the endpoint maps errors to HTTP status"

### Verify

Grep for `\broute\b` — only navigation / `routes.ts` references should remain.

---

## Step 5 — `docs/engineering/CODING_STANDARDS_FRONT_END.md`

**Status: done**

### Acceptance criteria

- [ ] References list: "Backend API layer (Route, Controller, Service, Repository)" → "Backend API layer (Endpoint, Controller, Service, Repository)"
- [ ] Other "route" occurrences left intact (page-navigation context)

### Verify

Read the references section. Confirm all other "route" mentions in the file are page-navigation related.

---

## Step 6 — `docs/engineering/TESTING_PHILOSOPHY.md`

**Status: done**

### Acceptance criteria

- [ ] E2E description: "real components, real API routes, real database" → "real components, real API endpoints, real database"
- [ ] API integration description: "API routes return correct HTTP responses" → "API endpoints return correct HTTP responses"
- [ ] Decision matrix row: "New/changed API route" → "New/changed API endpoint"; "Only if route is part of a critical user journey" → "Only if endpoint is part of a critical user journey"
- [ ] Decision matrix row: "Only if page calls API routes" → "Only if page calls API endpoints"

### Verify

Grep for `API routes?` — zero matches expected. Confirm remaining `route` hits are page-navigation context.

---

## Step 7 — Sibling skills

**Status: done**

### Acceptance criteria

- [x] `controller-layer/SKILL.md` § Naming: "Controllers are coupled to the route. Route name is acceptable" → "Controllers are coupled to the endpoint. Endpoint name is acceptable"
- [x] `service-layer/SKILL.md` § Client suffix table: "Route handlers | Controllers in API routes" → "Endpoint handlers | Controllers in API endpoints"
- [x] `repository-layer/SKILL.md` § Client suffix table: "Server-side route handlers (API routes)" → "Server-side endpoint handlers (API endpoints)"
- [x] `fe-service-layer/SKILL.md` § API client usage: "Browser services call backend API routes via `apiClient`" → "Browser services call backend API endpoints via `apiClient`"

### Verify

Grep `.opencode/skills/` for `API routes?` — zero matches. Grep for `\broute handler` — zero matches.

---

## Step 8 — `docs/engineering/decisions.md`

**Status: done**

### Acceptance criteria

- [x] New top-level section `## Naming` added (placed between `## Component Patterns` and `## Database & Auth`)
- [x] Entry added describing the rename rationale, the kept Supabase / Next.js names, and the response-interface naming convention with `Endpoint` infix

### Verify

Read `decisions.md` to confirm the new section is in place and reads cleanly.

---

## Step 9 — Rename Supabase server-endpoint client and `_server_route` suffix

**Status: done**

This step was promoted from "Open decisions deferred" after deciding to proceed. Type-safe endpoint registry remains out of scope.

### Source code renames (`src/`)

- [x] File `src/lib/server/supabase/client_server_route.ts` → `src/lib/server/supabase/client_server_endpoint.ts`
- [x] Type `SupabaseServerRouteClient` → `SupabaseServerEndpointClient`
- [x] Type `SupabaseServerRouteClientResult` → `SupabaseServerEndpointClientResult`
- [x] Class `CreateSupabaseServerRouteClientError` → `CreateSupabaseServerEndpointClientError`
  - Internal `this.name = "SupabaseServerRouteClientError"` → `"SupabaseServerEndpointClientError"`
  - Internal fallback message "Failed to create Supabase server route client" → "Failed to create Supabase server endpoint client"
- [x] Class `UnauthorizedUserServerRouteError` → `UnauthorizedUserServerEndpointError`
  - Internal `this.name = "UnauthorizedUserServerRouteError"` → `"UnauthorizedUserServerEndpointError"`
- [x] Function `createSupabaseServerRouteClientOrThrow` → `createSupabaseServerEndpointClientOrThrow`
- [x] Update import in `src/lib/server/nextjs/error_to_status.ts` (path + symbols)

### Docs/skills renames

Apply consistently across `.opencode/skills/` and `docs/engineering/`:

- [x] Variable `routeClient` → `endpointClient` (parameter name and usage)
- [x] Variable `routeClientResult` → `endpointClientResult`
- [x] Type `SupabaseServerRouteClient` → `SupabaseServerEndpointClient`
- [x] Function `createSupabaseServerRouteClientOrThrow` → `createSupabaseServerEndpointClientOrThrow`
- [x] Function `createSupabaseServerRouteClient` (return-based variant referenced in prose) → `createSupabaseServerEndpointClient`
- [x] Error class names in prose: `CreateSupabaseServerRouteClientError`, `UnauthorizedUserServerRouteError` → endpoint variants
- [x] Path `@server/supabase/client_server_route` → `@server/supabase/client_server_endpoint`
- [x] File reference `client_server_route.ts` → `client_server_endpoint.ts`
- [x] Suffix `_server_route` → `_server_endpoint` in all naming-convention tables and example identifiers
  - `getCurrentAuthUserServerRouteRepository` → `getCurrentAuthUserServerEndpointRepository`
  - `getProfileByIdServerRouteRepository` (and similar examples) → `getProfileByIdServerEndpointRepository`
  - `mergeAnonymousUserIntoUserServerRouteService` (if mentioned) → `...ServerEndpointService`
- [x] `fakeRouteClient` test fixture name in `controller-layer/SKILL.md` → `fakeEndpointClient`

### Files known to need edits

- `src/lib/server/supabase/client_server_route.ts` (rename file + symbols)
- `src/lib/server/nextjs/error_to_status.ts` (import + 2 instanceof checks)
- `.opencode/skills/route-layer/SKILL.md` (already renamed in Step 1)
- `.opencode/skills/controller-layer/SKILL.md`
- `.opencode/skills/service-layer/SKILL.md`
- `.opencode/skills/repository-layer/SKILL.md`
- `.opencode/skills/supabase-patterns/SKILL.md`
- `docs/engineering/CODING_STANDARDS_BACK_END.md`
- `docs/engineering/SUPABASE_AUTH.md`

### Verify

- [x] `npm run lint && npm run typecheck` pass
- [x] `rg "ServerRoute|server_route|routeClient|routeClientResult" src/` returns zero matches
- [x] `rg "ServerRoute|server_route|routeClient|routeClientResult|client_server_route" .opencode/skills/ docs/engineering/` returns zero matches (the plan file in `docs/product/specs/` is allowed to retain history references)
- [x] `rg "ServerEndpoint|server_endpoint|endpointClient|client_server_endpoint" src/` shows the new names

---

## Step 10 — Verification pass

**Status: done**

### Acceptance criteria

**Should be zero matches across `.opencode/skills/` and `docs/engineering/`:**

- [x] `\broute-layer\b` (the old skill name)
- [x] `Route Handler Pattern`
- [x] `route handlers \(API routes\)`
- [x] `API routes?` — each remaining hit must be intentional and reviewed

**Should appear (smoke check):**

- [x] `endpoint-layer` in `AGENTS.md` skills index
- [x] `Endpoint Pattern` in `CODING_STANDARDS_BACK_END.md`
- [x] `## Naming` section in `decisions.md`

**Must NOT have been changed (regression check):**

- [x] `@shared/routes/` import paths unchanged
- [x] `routes.ts` filename (page-navigation builder under `@shared/routes/`) unchanged
- [x] `next-intl`-related "routing" / "route" prose in FE doc unchanged
- [x] The literal Next.js filename `route.ts` under `src/app/api/**` is unchanged (Next.js convention)

### Verify

Run the greps above; read `AGENTS.md`, `endpoint-layer/SKILL.md`, and the § Four-Layer Architecture / § Endpoint Pattern / § Data Flow sections of `CODING_STANDARDS_BACK_END.md` end-to-end.

---

## Open decisions deferred

These are not part of this rename plan but should be addressed afterward:

1. **Type-safe endpoint registry** — mirroring `routes.ts` for API endpoints with full TS inference of path params, query, body, response. To be planned separately.
