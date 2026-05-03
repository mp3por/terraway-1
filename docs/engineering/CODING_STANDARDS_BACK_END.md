# Backend Coding Standards

This document describes the coding standards and conventions for the **backend API layer** in foodobox-api-web-2. It complements [CODING_STANDARDS_FRONT_END.md](./CODING_STANDARDS_FRONT_END.md) (UI and browser services) and [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md) (shared principles: Zod, boundaries, imports, tests).

**Note:** Rules that apply stack-wide (e.g. Zod usage, no barrel exports, parameter validation) are summarized in the cross-cutting doc; this document remains the **authoritative** reference for backend layers, domain shape, and API models.

---

## Design Decisions (Why)

### Four-Layer Architecture

We separate concerns into four layers plus provider so each has a single responsibility:

- **Endpoint** – HTTP boundary: create endpoint client, extract data from request, call controller, handle errors with `errorToStatus`. Does **not** contain business logic.
- **Controller** – Receives endpoint client and request; parses body, validates with `validateWithSchemaOrThrow`, gets user, creates admin client if needed, calls service. Throws on failure.
- **Service** – Business logic: orchestrate flows, call repositories and providers, return domain results. Throws on failure.
- **Repository** – Data access: execute Supabase queries, use mappers. Throws on failure.
- **Provider** – External dependencies (storage, third-party APIs). Same level as repository. Grouped by domain (like services). Throws or best-effort depending on use case.

**Why**: Keeps business logic testable without HTTP or database, keeps endpoints thin and focused on translation, keeps repositories as the single place for data access, centralizes error handling at the endpoint level.

### Repositories Grouped by Entity, Services and Providers by Domain

- **Repositories** live under `repositories/<entity>/` (e.g. `merge_token`, `profile`, `user`). They are tightly coupled to database tables.
- **Services** live under `services/<domain>/` (e.g. `auth`, `profile`, `triggers`). They are tightly coupled to use cases.
- **Providers** live under `providers/<domain>/` (e.g. `user`). They are coupled to external dependencies. Grouped by domain like services.

**Why**: Repositories map 1:1 to tables; services map 1:1 to features; providers map to external systems. Different coupling axes.

### Domain Types and Mappers

We introduce explicit domain types (e.g. `MergeToken`, `Profile`) instead of using Supabase types everywhere. Each entity has:

- **Read model** (`<entity>.ts`): type, Zod schema, `_from_database` mapper (Supabase Row → domain)
- **Write model** (`<entity>_write.ts`): type, Zod schema, `_to_database_create` and/or `_to_database_update` (domain → Supabase Insert/Update)

Repositories use these mappers when reading and writing.

**Why**: Decouples business logic from Supabase; enables future DB-agnostic flexibility; type-safe validation via Zod schemas.

### No Dependency Types in Application Code

Do not use types exported by dependencies (e.g. `User` from `@supabase/supabase-js`, `Tables<"profiles">`) in application code. Define our own domain models (`AuthUser`, `Profile`) and map dependency types to them at the boundary as soon as they enter the system.

**Why**: Dependency types can change; our domain reflects business concepts; swapping providers becomes easier.

**Map at the boundary**:

- **External clients** (Supabase auth, DB): Convert immediately when receiving — e.g. `authUserFromAuth(data.user)`, `profileFromDatabase(row)`. Only the boundary (AuthProvider, endpoint handlers, repositories) touches raw dependency types.
- **HTTP API responses**: Use explicit API models (`ProfileApi`, etc.). Endpoints return `EntityApi`; client uses `entityFromApi(data)` to validate and reconstruct the domain instance before storing in signals/state.

**Examples**: `AuthUser` instead of Supabase `User`; `Profile` instead of `Tables<"profiles">`.

**Exceptions**: Mappers accept dependency types as input. Types like `UserAttributes` for Supabase `updateUser()` params remain for API calls.

### Domain Models: Immutable Classes, Structure Only

Domain models are **classes** with no methods (structure only). All properties are `readonly`; constructor validates parameters with `validateWithSchemaOrThrow` and calls `Object.freeze(this)`. Classes implement a Shape interface; Shape schema validates constructor input. Row schemas satisfy `z.ZodType<Tables<"table">>` so DB schema changes surface as TypeScript errors. Mappers are **standalone functions** (not class methods): validate row with row schema, transform, return `new Entity(shape)`. All manipulation happens through `updateFrozen`.

**Why**: Every change is explicit and traceable; prevents accidental mutations.

### Domain Models: Explicit Null Over Optional, Arrays Default to Empty

- **No optional properties**: Domain models should be explicit. Do not use optional properties (`field?: T`). Instead, define the property and allow `null` (`field: T | null`). This indicates that the lack of value is deliberate, not accidental. It avoids ambiguity between "property not set" and "property set to null."
- **Exception — AuthUserWrite**: The only domain write model that may use optional properties is `AuthUserWrite`. It maps to Supabase auth's `UserAttributes` / `AdminUserAttributes` for `updateUser()` and must support partial updates (only include fields being changed). Other write models (e.g. `ProfileWrite`, `MergeTokenWrite`) follow the explicit-null rule.
- **Arrays are never optional**: Array subproperties cannot be optional. They are always defined and default to `[]`. When mapping from external sources (DB, Supabase types, APIs), use `?? []` to provide the default. This ensures consumers never need to check for `undefined` before iterating.
- **Row schemas are exempt**: Row schemas validate what the database or external dependency returns. They may use `z.T().optional()` for fields that the DB can omit. The mapper converts optional → explicit null when building the domain instance (e.g. `row.email ?? null`, `row.identities ?? []`).

**Why**: Explicit types improve clarity and prevent bugs from undefined vs null confusion. Arrays defaulting to `[]` simplifies consumer code (no `?.length` or `?? []` at call sites).

### Dates: Use `Date` in Domain, Strings at DB and HTTP Boundary

From a business perspective, timestamps (e.g. `createdAt`, `expiresAt`) should be timezone-aware dates, not strings. Use JavaScript `Date` in domain types. Mappers convert at the boundary: `_from_database` parses ISO string → `Date`; `_to_database_create`/`_to_database_update` convert `Date` → ISO string for Supabase. Over HTTP, JSON serializes dates as strings; use API models (see API Models) for the HTTP contract.

**Why**: `Date` is timezone-aware (stores UTC); business logic (e.g. expiry checks) works with real dates; DB and JSON use ISO strings.

### API Models for HTTP Responses

When an entity is returned over HTTP, define an explicit **API model** (e.g. `ProfileApi`) that is JSON-serializable and stable. Do not use domain types (`Profile`) in API response types — JSON serializes `Date` as string, so the client receives strings, not `Date` objects.

**Structure** (`<entity>_api.ts` in `domain/`):

- **EntityApi type** — Use `TO_JSON<EntityShape>` so dates become `string`; matches JSON over the wire.
- **entityApiSchema** — Zod schema with `z.string()` for date fields (not `z.date()`).
- **entityToApi(entity)** — Maps domain → API (e.g. `createdAt.toISOString()`).
- **entityFromApi(data)** — Validates with `entityApiSchema`, parses date strings to `Date`, returns domain instance.

**Usage**: API endpoints return `ProfileApi`; use `profileToApi(profileFromDatabase(row))` before `jsonOk`. Client uses `profileFromApi(response.data.profile)` to get `Profile`.

**Why**: Explicit HTTP contract; type-safe on both sides; `profileFromApi` correctly expects strings and parses them to `Date`.

### Dictionary Parameters

All service and repository functions take a single options object (e.g. `{ token, adminClient }`) instead of positional arguments.

**Why**: Readable call sites, easy to add optional params, self-documenting.

### Throw-Based Error Handling

Repositories, services, and controllers throw on failure. The endpoint wraps the controller call in try/catch and uses `errorToStatus` to map errors to HTTP status codes. Errors are exceptional; the happy path stays linear.

**Why**: Simplifies consumer code; centralizes error_to_status mapping at the endpoint level.

### One Function Per File

Each file from the Four-Layer Architecture exports exactly one function. File names use snake_case; function names use camelCase. Shared utilities and mappers are acceptable exceptions.

**Why**: Easy to locate, focused modules, consistent naming.

### No Barrel Exports

Import directly from each file (e.g. `@server/repositories/profile/get_profile_by_id_server_endpoint_repository`). No `index.ts` re-exports.

**Why**: Explicit dependencies, better tree-shaking, no circular dependency risk.

### Validation (Defense in Depth)

Endpoint validates with Zod for the HTTP layer. Controller validates body. Service also validates inputs before business logic.

**Why**: Fail fast at the boundary; service remains safe even if called from another entry point.

### Zod: Validation Only, No Coercion

Zod schemas are for validation only. Never use coercion (`z.coerce.*`). Validation must not manipulate or transform data — it only checks that data conforms to the schema. Data transformation (e.g. string → Date) belongs in mappers.

**Why**: Clear separation of concerns; validation is a pure check; transformation is explicit in mappers.

### Zod: No String Format Validation

Except for emails do not validate string format in Zod (no `.uuid()`, `.datetime()`, `.url()`, etc.). Schemas only check basic structure (e.g. `z.string()`, `z.string().min(1)` for non-empty). For domain-specific values (e.g. status codes, known string literals), create enums: define the enum type, use it in the domain model, and let the mapper transform between DB representation and domain enum.

**Example**: If the DB has `status: number` with `0 = notUsed`, `1 = used`, create `MergeTokenStatus` enum, type the domain field as `status: MergeTokenStatus`, and the mapper converts `row.status` → enum value.

**Why**: Format validation couples schemas to implementation details; enums make domain semantics explicit and keep transformation in mappers.

### Param Validation (First Thing, All Layers)

The first thing **every function** does is validate its parameters with Zod. This applies to all layers: mappers, repositories, services, controllers, and any other backend function. Use `validateWithSchemaOrThrow`: pass data and a dedicated params schema (e.g. `MergeDataServiceParamsSchema`, `GetProfileByIdRepositoryParamsSchema`). Each function defines its own params schema. **Never use the return value** of `validateWithSchemaOrThrow`; use the original input after validation.

**Composing business field validations**: When a service's params schema includes a field whose validation rules are already defined in a shared form/body schema (e.g. `password` with min-length, `email` with format), **compose** the field from the shared schema using `.shape.fieldName` instead of re-declaring the rules. This keeps validation rules in sync between client forms and server services while still letting each function own its params schema.

```ts
// Good: compose business rules from shared schema
import { registerFormDataSchema } from "@shared/validations/register_form_data_schema";

const registerServiceParamsSchema = z.object({
  email: registerFormDataSchema.shape.email,       // reuses z.email(…) rule
  password: registerFormDataSchema.shape.password,  // reuses z.string().min(8, …) rule
  user: z.instanceof(AuthUser),
  // ... other service params
});
```

**Do not** use `.shape.fieldName` for non-business fields (e.g. `user`, `client`, `adminClient`) — those are service-specific and should be defined inline.

**Why**: Ensures the caller invoked the function with correct parameters; clear error messages; reusable pattern across the entire backend. Shared schema composition prevents drift between client and server validation rules.

### Supabase Client Injection

Services receive the Supabase client(s) they need. The endpoint or controller creates the client(s) and passes them in.

**Why**: Services stay testable; no coupling to `createSupabaseAdminClient` internally.

### Co-located Tests

Unit tests live next to the source file (e.g. `merge_anonymous_user_into_user_server_endpoint_service.test.ts` next to `merge_anonymous_user_into_user_server_endpoint_service.ts`).

**Why**: Easy to find; keeps test and implementation together.

---

## Conventions (How)

### API Response Types

- Use `EntityApi` (e.g. `ProfileApi`) in API response interfaces, not domain types. Endpoints convert domain → API with `entityToApi()` before `jsonOk`.

### Endpoint Pattern

- Two try-catch blocks: (1) `createSupabaseServerEndpointClientOrThrow`, (2) controller call
- On catch: `jsonFail(error, errorToStatus(error))`
- Use `applyCookies` when available (after first try succeeds)

### Controller Pattern

- Params: `{ endpointClient, request }` (or `{ endpointClient, data }` for no-body endpoints)
- Parse body, validate with `validateWithSchemaOrThrow`
- Use `getCurrentAuthUserServerEndpointRepository` to get the user; pass the user to the service. Auth/identity checks like `userIsNotAnonymousOrThrow` are business rules and belong in the service, not the controller.
- Call service; let it throw

### Error Handling

- **errorToStatus**: Maps error types to HTTP status (ValidationError→400, NotFoundError→404, UnauthorizedUserServerEndpointError→401, UserMustNotBeAnonymousError→400, CreateSupabaseServerEndpointClientError→500, CreateSupabaseAdminClientError→500, default→500)
- **Custom errors**: `ValidationError`, `NotFoundError`, `UserMustNotBeAnonymousError`, `CreateSupabaseServerEndpointClientError`, `CreateSupabaseAdminClientError`

### Supabase Client Helpers

- `createSupabaseServerEndpointClientOrThrow` – returns `{ supabase, applyCookies }` or throws
- `createSupabaseAdminClientOrThrow` – returns admin client or throws
- Return-based variants (`createSupabaseServerEndpointClient`, `createSupabaseAdminClient`) remain for endpoints not yet migrated

### Validation Helpers

- `validateWithSchemaOrThrow` – preferred. Throws `ValidationError` on failure. **Never use the return value**; use the original input after the call. Validation is a pure check; transformation stays explicit in the caller.
- `validateWithSchema` – returns `{ data, error }` for legacy callers only

### Auth Helpers

- `getCurrentAuthUserServerEndpointRepository` – call with `{ client: endpointClient }` to get `AuthUser` or throw `UnauthorizedUserServerEndpointError` when not logged in.
- `userIsNotAnonymousOrThrow` – throws when user is anonymous (use when non-anonymous required). Typically called from services when a use case requires a non-anonymous user.

### Folder Structure

`src/lib/` is split into three top-level boundaries with dedicated path aliases:

- **`src/lib/server/`** (`@server/*`) – Server-only code: controllers, services, repositories, providers, nextjs helpers, Supabase server clients
- **`src/lib/client/`** (`@client/*`) – Client-only code: API client, browser auth handlers, browser Supabase client
- **`src/lib/shared/`** (`@shared/*`) – Code used by both: domain models, auth pure logic, validation schemas, errors, utility modules

```
src/lib/
  server/
    controllers/
      <domain>/
        <action>_<entity>_controller.ts
        <schema>_body_schema.ts           # controller-specific body schemas (e.g. merge_data_body_schema.ts)
    repositories/
      <entity>/
        get_<entity>_by_<field>_<client>_repository.ts
        find_<entity>_<client>_repository.ts
        create_<entity>_<client>_repository.ts
        update_<entity>_<client>_repository.ts
        delete_<entity>_by_<field>_<client>_repository.ts
    providers/
      <domain>/
        <action>_<entity>_<client>_provider.ts
    services/
      <domain>/
        <action>_<entity>_<client>_service.ts
    nextjs/
      error_to_status.ts
    supabase/
      client_server_endpoint.ts
      client_server_admin.ts
      client_server_components.ts
  client/
    api/
      client.ts                          # axios-based API client
    auth/
      login_handler_browser.ts           # login flow orchestration
      login_form_data_schema.ts          # client-only login validation
    supabase/
      client_browser.ts
  shared/
    auth/
      user_is_anonymous.ts               # pure auth helpers (no Supabase client)
      session_refresh_query.ts
      ...
    domain/
      <entity>/
        <entity>.ts                      # Read: class, row schema, shape schema, entityFromDatabase
        <entity>_api.ts                  # API: EntityApi type, entityApiSchema, entityToApi, entityFromApi
        <entity>_write.ts                # Write: type, schema, _to_database_create/update
    errors/
      validation_error.ts
      not_found_error.ts
      ...
    validations/
      register_form_data_schema.ts       # shared form/body schemas (used by both client forms and server services)
      profile_form_data_schema.ts
      password_form_data_schema.ts
      avatar_body_schema.ts
    dates/
      display_date.ts
    immutable/
      immutable.ts
    types/
      to_json.ts
    zod/
      validate_with_schema.ts
```

**Import aliases**: Use `@server/*`, `@client/*`, `@shared/*` for cross-boundary imports. Within the same boundary, relative imports are acceptable.

**Validation schema placement**: A validation schema lives in `shared/validations/` only if it is actually used by both client and server code. If a schema is consumed by only one side, it stays co-located with its sole consumer (e.g. `login_form_data_schema.ts` in `client/auth/`, `merge_data_body_schema.ts` in `server/controllers/auth/`).

**Schema naming**: `*_form_data_schema.ts` for form validation schemas, `*_body_schema.ts` for request body schemas.

### Naming

| Layer      | File (snake_case)                      | Function (camelCase)            |
| ---------- | --------------------------------------- | ------------------------------ |
| Repository | `get_profile_by_id_server_endpoint_repository.ts` | `getProfileByIdServerEndpointRepository` |
| Service    | `merge_anonymous_user_into_user_server_endpoint_service.ts` | `mergeAnonymousUserIntoUserServerEndpointService` |
| Controller | `merge_data_controller.ts`              | `mergeDataController`          |
| Provider   | `delete_user_scoped_data_admin_provider.ts` | `deleteUserScopedDataAdminProvider` |
| Domain     | `profile.ts`                            | `profileFromDatabase`, `profileSchema` |
| Domain     | `profile_api.ts`                        | `profileToApi`, `profileFromApi`, `ProfileApi` |
| Domain     | `profile_write.ts`                      | `profileWriteToDatabase`, `profileWriteSchema` |

### Naming Conventions

- **Principle**: Use explicit names that let the reader understand what the function does without reading the implementation (e.g. `getUserByIdOrThrow`, `mergeAnonymousUserIntoUserServerEndpointService`).
- **Controllers**: Coupled to the endpoint. Endpoint name is acceptable (e.g. `mergeDataController` for `POST /api/auth/merge-data`).
- **Services**: Coupled to functionality, not the endpoint. Name describes the use case (e.g. `mergeAnonymousUserIntoUserServerEndpointService`, not `mergeDataService`). Include a client-type suffix (`ServerEndpoint`, `Browser`, `Admin`) before `Service` to indicate the context where the service must be invoked (see Service Client Type Suffix).
- **Repositories**: `get<Entity>By<Field>Repository`, `delete<Entity>ByIdRepository`, etc. Describe the data operation. Include a client-type suffix (`ServerEndpoint`, `Browser`, `Admin`) before `Repository` to indicate the required Supabase client (see Repository Client Type Suffix).
- **Providers**: Same as services—describe the external operation (e.g. `deleteUserScopedDataAdminProvider`). Include a client-type suffix (`ServerEndpoint`, `Browser`, `Admin`) before `Provider` to indicate the required Supabase client (see Provider Client Type Suffix).
- **Helpers that throw**: Suffix with `OrThrow` when they throw on failure (e.g. `userIsNotAnonymousOrThrow`, `createSupabaseServerEndpointClientOrThrow`).
- **File names**: snake_case. Function names: camelCase. Params schema: `<functionName>ParamsSchema`.

### Repository Patterns

| Pattern                         | Use case           | Returns   |
| ------------------------------- | ------------------ | --------- |
| `find_<entity>_repository`     | List/query         | `Entity[]` (throws on error) |
| `get_<entity>_by_<field>_repository` | Single lookup | `Entity` (throws on error)   |
| `create_<entity>_repository`   | Insert             | `Entity` (throws on error)   |
| `update_<entity>_repository`   | Update (partial)   | `void` (throws on error)      |
| `delete_<entity>_by_<field>_repository` | Delete       | `void` (throws on error)      |

### Repository Client Type Suffix

Repository file and function names include a suffix indicating the Supabase client type they require. This makes it explicit which client to pass when calling the repository.

| Suffix          | Client Type               | Use case                                      |
| --------------- | ------------------------- | --------------------------------------------- |
| `_server_endpoint` | `SupabaseServerEndpointClient` | Server-side endpoint handlers (API endpoints) |
| `_browser`      | `SupabaseBrowserClient`   | Client components (browser, client-side auth) |
| `_admin`        | `SupabaseAdminClient`     | Server-side operations that bypass RLS         |

**Examples**:
- `get_current_auth_user_server_endpoint_repository.ts` → `getCurrentAuthUserServerEndpointRepository` (endpoint handlers)
- `create_anonymous_user_browser_repository.ts` → `createAnonymousUserBrowserRepository` (client components)
- `get_user_by_id_admin_repository.ts` → `getUserByIdAdminRepository` (admin operations)

### Provider Client Type Suffix

Provider file and function names include a suffix indicating the Supabase client type they require. This makes it explicit which client to pass when calling the provider.

| Suffix          | Client Type               | Use case                                      |
| --------------- | ------------------------- | --------------------------------------------- |
| `_server_endpoint` | `SupabaseServerEndpointClient` | Server-side endpoint handlers (API endpoints) |
| `_browser`      | `SupabaseBrowserClient`   | Client components (browser, client-side auth) |
| `_admin`        | `SupabaseAdminClient`     | Server-side operations that bypass RLS         |

**Examples**:
- `delete_user_scoped_data_admin_provider.ts` → `deleteUserScopedDataAdminProvider` (admin operations)

### Service Client Type Suffix

Service file and function names include a suffix indicating the context where the service must be invoked (which Supabase client(s) the caller must provide).

| Suffix          | Context                    | Use case                                      |
| --------------- | -------------------------- | --------------------------------------------- |
| `_server_endpoint` | Endpoint handlers (API endpoints) | Services invoked from controllers with endpointClient |
| `_browser`      | Client components          | Services invoked from browser (client-side)   |
| `_admin`        | Admin operations           | Services that use only adminClient            |

**Examples**:
- `merge_anonymous_user_into_user_server_endpoint_service.ts` → `mergeAnonymousUserIntoUserServerEndpointService` (endpoint handlers)
- `delete_user_admin_service.ts` → `deleteUserAdminService` (admin operations)

### Return Types

- `get`/`find`/`create`: Return `T`; throw on error
- `update`/`delete`: Return `void`; throw on error
- Use shared `NotFoundError` when `.single()` returns no rows (error code `PGRST116`)

### Immutable Domain Objects

- **Classes**: Domain read models are classes with `readonly` properties and no methods. Constructor validates params with `validateWithSchemaOrThrow`; `Object.freeze(this)` at end. Never use the return value of `validateWithSchemaOrThrow`; use the original input.
- **Shape interface**: Class implements `EntityShape`; Shape schema validates constructor input.
- **Optional values (shape schema only)**: Use `T | null` in the Shape interface and `z.T().nullable()` in the shape schema. Never use `field?: T` or `z.T().optional()` in shape schemas. Row schemas may use `.optional()` to validate DB responses that omit fields.
- **Arrays**: Use `readonly T[]` (required). In mappers, use `source.identities ?? []` when the external source may omit the array.
- **Row schema**: Validates DB row; satisfies `z.ZodType<Tables<"table">>` so table changes require schema updates.
- **Mappers**: Standalone functions (e.g. `mergeTokenFromDatabase`). Validate row with row schema via `validateWithSchemaOrThrow` (do not use return value), transform from `row`, return `new Entity(shape)`.
- **Instance schema**: `z.instanceof(Entity)` for fast validation when receiving domain objects at function boundaries.
- **Services**: To derive a new domain instance from an existing one, use `updateFrozen(base, patch)`. Never mutate in place.
- **Utilities**: `updateFrozen`, `deepFreeze` in `src/lib/shared/immutable/immutable.ts`.

### Domain Model Definition

Each domain read model follows this structure (see `merge_token.ts`):

1. **Row schema** – `z.object({ ... }) satisfies z.ZodType<Tables<"table">>` — validates DB row (snake_case). Row schemas may use `z.T().optional()` for fields the DB can omit; the mapper normalizes to `null` or `[]` when constructing the domain instance.
2. **Shape interface** – Domain shape with camelCase (e.g. `MergeTokenShape`)
3. **Shape schema** – `z.object({ ... }) satisfies z.ZodType<Shape>` — validates constructor input
4. **Class** – Implements Shape, `readonly` properties, no methods. Constructor:
   - `validateWithSchemaOrThrow(data, shapeSchema, "Invalid Entity");` (do not use return value)
   - Assign from `data`, `Object.freeze(this)`
5. **Instance schema** – `z.instanceof(Entity)` for fast validation at boundaries
6. **Mapper** – `entityFromDatabase(row)`: `validateWithSchemaOrThrow(row, rowSchema, "...")` (do not use return value), transform from `row`, `return new Entity(shape)`

**Rule**: Never use the return value of `validateWithSchemaOrThrow`. Use the original input after validation.

### Domain Write Model Conventions

- **WRITE schemas derive from BASE** via Zod composition (`.partial()`, `.omit()`, `.pick()`, `.extend()`). Use `.partial({ id: true })` to make `id` optional for create/update flows.
- **Use `satisfies z.ZodType<WriteShape>`**; never `as z.ZodType<...>`.
- **WRITE models are immutable classes** like BASE: `readonly` properties, constructor validation, `Object.freeze(this)`.
- **One WRITE model with optional `id`** for create (id absent) and update (id present).
- **AuthUserWrite exception**: `AuthUserWrite` may use optional properties for all fields (not just `id`) because it maps to Supabase auth's partial update API. See "Domain Models: Explicit Null Over Optional" for the rationale.
- **Mapper naming**: `profileWriteToDatabase` maps `ProfileWrite` to `TablesUpdate` directly (all values, no conditional logic).
- **Nested WRITE types** derive from nested BASE types when applicable.
- **Merging partial updates**: When the frontend sends partial data and you need a full WRITE model, merge with an existing domain instance using spread: `{ ...profile, ...updates }`. Spreading a class instance copies its enumerable own properties to a plain object; no separate `toShape` helper is needed for simple merges.

```ts
// Constructor
constructor(data: MergeTokenShape) {
  validateWithSchemaOrThrow(data, mergeTokenShapeSchema, "Invalid MergeToken");
  this.id = data.id;
  this.token = data.token;
  this.anonymousUserId = data.anonymousUserId;
  this.createdAt = data.createdAt;
  this.expiresAt = data.expiresAt;
  Object.freeze(this);
}

// Mapper
export function mergeTokenFromDatabase(row: Tables<"merge_tokens">): MergeToken {
  validateWithSchemaOrThrow(row, mergeTokenRowSchema, "Invalid merge token row");
  return new MergeToken({
    id: row.id,
    token: row.token,
    anonymousUserId: row.anonymous_user_id,
    createdAt: new Date(row.created_at),
    expiresAt: new Date(row.expires_at),
  });
}
```

### Dates in Domain Types

- **Domain**: Use `Date` for timestamps (`createdAt`, `expiresAt`, etc.). Schema: `z.date()` (validation only; no coercion).
- **Mappers**: `_from_database` uses `new Date(row.created_at)`; `_to_database_create` uses `data.createdAt.toISOString()`.
- **Strings**: Use `z.string()` (optionally `.min(1)` for non-empty). No `.uuid()`, `.email()`, `.datetime()`, or other format validators.

### Supabase `.single()`

`.single()` enforces exactly one row. It is a strict assertion operator, not a convenience fetch.

- When `error` is null, `row` is guaranteed to be present. Do **not** check `if (!row)`.
- When no rows: `error.code === "PGRST116"` — throw `NotFoundError`.
- When multiple rows: Supabase returns an error; throw it.

### Param Validation with `validateWithSchemaOrThrow` (All Layers)

Use `validateWithSchemaOrThrow` from `@shared/zod/validate_with_schema` at the start of **every function** — mappers, repositories, services, controllers, and any other backend layer. Each function validates its parameters before doing work. **Never use the return value**; use the original input after the call.

```ts
// Example: service
validateWithSchemaOrThrow(params, mergeAnonymousUserIntoUserServerEndpointServiceParamsSchema, "Invalid parameters");
const { token, user, adminClient } = params;

// Example: repository
validateWithSchemaOrThrow(params, getProfileByIdServerEndpointRepositoryParamsSchema, "Invalid parameters");
const { userId, client } = params;  // use original input
```

- **Applies to**: Services, repositories, mappers, controllers, and any function that accepts parameters
- **Params**: `validateWithSchemaOrThrow(data, schema, defaultMessage?)` — data (unknown), schema (z.ZodType<T>), defaultMessage (fallback when no issue message, default "Invalid parameters")
- **Throws**: `ValidationError` on failure
- **Rule**: Never use the return value; use the original input after validation
- **ValidationError**: extends `Error`, has `issues` property (ZodIssue[]) for programmatic access; message is first issue or formatted list

### Data Flow

```mermaid
flowchart LR
    Endpoint[Endpoint] -->|try/catch, errorToStatus| Controller[Controller]
    Controller -->|validateWithSchemaOrThrow| Service[Service]
    Service -->|business logic| Repo[Repository]
    Service -->|business logic| Provider[Provider]
    Repo -->|Supabase + mappers| DB[(Database)]
    Provider -->|external deps| Ext[Storage etc]
    Repo -->|domain types| Service
    Service -->|data| Controller
    Controller -->|data| Endpoint
    Endpoint -->|jsonOk/jsonFail| Client[Client]
```

---

## References

- [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md) – Shared principles (Zod, boundaries, imports, tests)
- [CODING_STANDARDS_FRONT_END.md](./CODING_STANDARDS_FRONT_END.md) – Frontend Component-Service architecture
- [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) – Testing approach
