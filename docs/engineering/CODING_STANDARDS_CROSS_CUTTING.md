# Cross-cutting coding standards

This document summarizes **principles that apply across the whole codebase** (browser services, API routes, domain, tests). Layer-specific rules live in the dedicated docs below.

---

## Where to go next

- [CODING_STANDARDS_FRONT_END.md](./CODING_STANDARDS_FRONT_END.md) – Component–Service architecture, UI layout, consuming APIs from the client.
- [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md) – Route, Controller, Service, Repository, Provider; domain and API model structure on the server.
- [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) – How we test components and services.

Shared rules in this file are elaborated (with examples and tables) in the backend document where they originated; the backend doc remains authoritative for **immutable domain classes**, row/shape schemas, and HTTP API model layout.

---

## Types at boundaries

Do not treat dependency or SDK types as the app’s core model. Map at the boundary as soon as data enters our code (e.g. Supabase auth user → `AuthUser`, DB row → domain entity).

For **HTTP**, the wire shape is an explicit **API model** (`EntityApi`, e.g. `ProfileApi`). Routes return API shapes; the client validates unknown JSON and rebuilds domain instances with `entityFromApi` (see “API Models for HTTP Responses” in [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md)).

---

## Zod

- **Validation only** – Schemas check shape; they do not transform data. Do not use `z.coerce.*`.
- **Transformation elsewhere** – e.g. ISO strings → `Date` happen in mappers or in `*FromApi` functions, not inside Zod as coercion.
- **String formats** – Except for email, do not validate string formats in Zod (no `.uuid()`, `.url()`, `.datetime()`, etc.). Prefer `z.string()`, `z.string().min(1)` where needed; domain-specific values use enums and mappers where applicable.

### Zod error map (i18n)

A global error map in [`src/lib/shared/zod/zod-error-map.ts`](../../src/lib/shared/zod/zod-error-map.ts) maps Zod issue codes to `validation.*` translation keys using `z.config({ customError })`. This means **most client-facing schemas do not need custom error messages** — the global map provides them automatically.

**Priority chain** (highest to lowest):

1. **Per-schema `error`** — e.g. `.refine(fn, "validation.avatarNotImage")` — beats the global map
2. **Global `customError`** — the error map in `zod-error-map.ts`
3. **Global `localeError`** — Zod's built-in English locale (fallback)

**Global map coverage:**

| Zod Issue | Translation Key |
|-----------|-----------------|
| `too_small` (string, min=1) | `validation.required` |
| `too_small` (string, min>1) | `validation.minLength` |
| `too_small` (number) | `validation.tooSmall` |
| `too_big` | `validation.tooBig` |
| `invalid_format` (email) | `validation.emailInvalid` |
| `invalid_format` (other) | `validation.invalidFormat` |
| `invalid_type` | `validation.invalidType` |
| everything else | `validation.invalid` |

**Rules:**

- Do not add custom error messages to client-facing schemas unless the generic message is insufficient (e.g. `.refine()` with domain-specific logic).
- When a custom message is needed, use a `validation.*` translation key — not a raw English string.
- Server-side param schemas (repositories, services, providers) are internal and do not need translation keys.

---

## Parameter validation

The first step in a function should be to validate its inputs with a **dedicated params schema**. Use `validateWithSchemaOrThrow` from `@shared/zod/validate_with_schema` where the project already uses it. For business field validations shared between client forms and server services, compose from shared schemas using `.shape.fieldName` (see [CODING_STANDARDS_BACK_END.md § Param Validation](./CODING_STANDARDS_BACK_END.md#param-validation-first-thing-all-layers)).

**Never use the return value** of `validateWithSchemaOrThrow`; use the original argument after the call.

---

## Call shape

Prefer a **single options object** for public functions (e.g. `{ data, isAnonymous, supabase }`) instead of long positional parameter lists. Keeps call sites readable and makes optional fields easy to add.

---

## Imports

**No barrel exports** – Do not use `index.ts` files to re-export modules. Import from the concrete file path. Improves explicit dependencies and avoids circular import issues.

---

## Tests

Unit tests live **next to** the source file (e.g. `foo.test.ts` beside `foo.ts`). Component and service testing goals are described in [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md).

---

## Errors (high level)

- **Backend** – Repositories, services, and controllers **throw** on failure; the route maps errors to HTTP status via `errorToStatus`.
- **Frontend** – Parameter validation may throw (same helper as above). **User-visible flows** may instead return a **discriminated union** (e.g. `{ success: false; error: string }`) for expected failures, or use **best-effort** helpers that catch and swallow errors when the UX should continue. Choose deliberately per function; see [login_handler_browser.ts](../../src/lib/client/auth/login_handler_browser.ts) for examples.

---

## Domain models (pointer)

Domain read models are **immutable classes** (structure only, `readonly`, `Object.freeze`); updates go through `updateFrozen`. Full conventions live in [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md).
