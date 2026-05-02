# Plan: Page Routes Repository (Prerequisite)

## Goal

Establish a centralized, type-safe page routes module so route paths and required params are no longer hardcoded. Use `next-intl`'s `defineRouting` for runtime locale handling and `createNavigation` for typed client-side navigation. The path builders (`routes.ts`) are the **single source of truth for which routes exist and what params they require** — `pathnames` is intentionally not configured.

## Final design decisions (locked)

| Decision | Choice |
|---|---|
| Builder signatures | Single options object (project standard) |
| Locale in builders | No — locale-less paths; `next-intl` injects locale at render |
| Query parameters | Generic `Record<string, QueryValue \| QueryValue[]>` via shared `buildQueryString` |
| `pathnames` in `defineRouting` | **Not configured** — `routes.ts` is the type-safety boundary |
| Per-locale translated paths | Deferred (would re-introduce `pathnames`) |
| API endpoint builders | Deferred (separate `endpoints.ts` later) |
| Initial route inventory | Strict — only `home: "/"` |
| `routing.ts`, `routes.ts`, `build_query_string.ts` location | `src/lib/shared/routes/` (cross-boundary) |
| `navigation.ts` location | `src/lib/client/i18n/navigation.ts` (next-intl-specific, client-only) |
| `@shared/i18n/config.ts` | Kept — `routing.ts` re-uses its `locales`/`defaultLocale` |

## Final structure

```
src/lib/shared/routes/
  routing.ts                    # defineRouting({ locales, defaultLocale, localePrefix: "always" })
  build_query_string.ts         # generic ?a=1&b=2 helper (URLSearchParams)
  build_query_string.test.ts
  routes.ts                     # { home: (params?) => "/" + qs(params?.query) }
  routes.test.ts

src/lib/client/i18n/
  navigation.ts                 # createNavigation(routing) → Link, redirect, useRouter, usePathname, getPathname
  LanguageSwitcher.tsx          # already here; refactored in Step 7

src/middleware.ts               # rework: createMiddleware(routing)
src/lib/server/i18n/request.ts  # rework: read routing.locales / routing.defaultLocale
```

## Status legend

`pending` → `in_progress` → `done`. STOP after each step and wait for "continue".

---

## Step 1 — Create plan directory and plan file

**Status: done**

### Description
Create `docs/plans/` and the plan file with the full step list and statuses.

### Files
- `docs/plans/page-routes-repository.md` (new)

### Acceptance criteria
- [x] Plan file exists with all steps, all statuses set to `pending`.

### Verify
- `ls docs/plans/page-routes-repository.md`

---

## Step 2 — Add `routing.ts` (single source of truth for next-intl runtime)

**Status: done**

### Description
Create `src/lib/shared/routes/routing.ts` exporting `routing = defineRouting({ locales, defaultLocale, localePrefix: "always" })`. Reuse `locales`/`defaultLocale` from `@shared/i18n/config`. No `pathnames` map.

### Files
- `src/lib/shared/routes/routing.ts` (new)

### Acceptance criteria
- [ ] `routing` is exported and reuses `locales`/`defaultLocale` from `@shared/i18n/config`.
- [ ] No `pathnames` configured.
- [ ] `localePrefix: "always"`.

### Verify
- `npm run typecheck`
- `npm run lint`

---

## Step 3 — Add `buildQueryString` helper + tests

**Status: done**

### Description
Create `src/lib/shared/routes/build_query_string.ts` and co-located test file. Uses native `URLSearchParams`. Skips `null`/`undefined`. Coerces `number`/`boolean`. Arrays repeat the key. Returns `""` when empty, otherwise prefixes with `?`.

### Files
- `src/lib/shared/routes/build_query_string.ts` (new)
- `src/lib/shared/routes/build_query_string.test.ts` (new)

### Acceptance criteria
- [ ] Function returns documented shape.
- [ ] Tests cover empty input, single param, mixed types, null/undefined skipped, arrays repeated, URL encoding, key order.
- [ ] No external dependencies.

### Verify
- `npm run test -- build_query_string`
- `npm run typecheck`
- `npm run lint`

---

## Step 4 — Add `routes.ts` builder + tests

**Status: done**

### Description
Create `src/lib/shared/routes/routes.ts` with `home` builder. Header comment documents the rules.

### Files
- `src/lib/shared/routes/routes.ts` (new)
- `src/lib/shared/routes/routes.test.ts` (new)

### Acceptance criteria
- [ ] Builder uses single options-object signature.
- [ ] Returns locale-less path.
- [ ] Header comment documents the four rules.
- [ ] Tests pass.

### Verify
- `npm run test -- routes`
- `npm run typecheck`
- `npm run lint`

---

## Step 5 — Add `@client/i18n/navigation.ts`

**Status: done**

### Description
Create `src/lib/client/i18n/navigation.ts` exporting `createNavigation(routing)` results.

### Files
- `src/lib/client/i18n/navigation.ts` (new)

### Acceptance criteria
- [ ] Exports `Link`, `redirect`, `useRouter`, `usePathname`, `getPathname` bound to `routing`.
- [ ] Header comment notes route type-safety lives in `routes.ts`.
- [ ] No re-exports from `next/navigation`.

### Verify
- `npm run typecheck`
- `npm run lint`

---

## Step 6 — Rewire middleware and `request.ts` to consume `routing`

**Status: done**

### Description
- `src/middleware.ts`: replace `createIntlMiddleware({...})` with `createMiddleware(routing)`. Matcher and Supabase wrap unchanged.
- `src/lib/server/i18n/request.ts`: read `routing.locales`/`routing.defaultLocale`.

### Files
- `src/middleware.ts` (edit)
- `src/lib/server/i18n/request.ts` (edit)

### Acceptance criteria
- [ ] `middleware.ts` uses `createMiddleware(routing)`.
- [ ] `request.ts` reads locale config from `routing`.
- [ ] Behavior identical.

### Verify
- `npm run typecheck`
- `npm run lint`
- `npm run build`

---

## Step 7 — Refactor `LanguageSwitcher` to typed navigation

**Status: done**

### Description
Replace `segments[1] = newLocale` with `router.replace(pathname, { locale: newLocale })` using typed `useRouter`/`usePathname` from `./navigation`.

### Files
- `src/lib/client/i18n/LanguageSwitcher.tsx` (edit)

### Acceptance criteria
- [ ] No `pathname.split("/")` / `segments[1] = ...` remains.
- [ ] Imports come from `./navigation`.

### Verify
- `npm run typecheck`
- `npm run lint`
- `npm run test`

---

## Step 8 — Update documentation

**Status: done**

### Description
Update FE standards doc, AGENTS.md, and decisions log to reflect the new routing model.

### Files
- `docs/engineering/CODING_STANDARDS_FRONT_END.md` (edit)
- `docs/engineering/decisions.md` (edit)
- `AGENTS.md` (edit)

### Acceptance criteria
- [ ] FE standards no longer references `getRouteHref` / `goToRoute`.
- [ ] FE standards shows new pattern with `@shared/routes/*` and `@client/i18n/navigation.ts`.
- [ ] FE standards i18n table updated with three new rows.
- [ ] Decisions log has new "Routing" section.
- [ ] AGENTS.md routes mention consistent.

### Verify
- `npm run format:check`

---

## Step 9 — Final verification pass

**Status: done**

### Verify
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

### Acceptance criteria
- [x] All checks pass.
- [x] Plan file fully marked `done`.
