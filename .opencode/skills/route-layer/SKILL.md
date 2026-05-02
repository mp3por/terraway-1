---
name: route-layer
description: Load this skill when creating or modifying API route handlers — standard and admin/cron patterns, response interfaces, error handling, applyCookies wrapping.
---

# Route Layer Patterns

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Route Handler Pattern.

## Route implementation

### No tests for routes

Routes are thin HTTP boundary functions. They are NOT unit tested — they are covered by E2E tests. Route logic is minimal: create client, call controller, handle errors, return JSON.

### Two route patterns

| Pattern | Use case | Auth | Client | Cookies |
|---------|----------|------|--------|---------|
| **Standard** | User-facing API endpoints | Session from cookies | `createSupabaseServerRouteClientOrThrow` | `applyCookies` wraps both success and error |
| **Admin/cron** | Background jobs, triggers | Secret-based (header) | `createSupabaseAdminClientOrThrow` | No `applyCookies` |

### Response interface naming

```typescript
export interface VerbEntityResponseDataSuccess extends ApiOk<{
  entity: EntityApi;
}> {}

export interface VerbEntityResponseDataError extends ApiErr {}
```

Examples: `RegisterUserResponse`, `GetProfileResponseDataSuccess`, `CleanupAnonymousUsersResponseDataSuccess`.

---

## Standard route template

Two try-catch blocks. First creates the route client; second calls the controller. `applyCookies` wraps both success and error responses in the second block.

```typescript
import type { NextRequest } from "next/server";
import { entityController } from "@server/controllers/entity/entity_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerRouteClientOrThrow } from "@server/supabase/client_server_route";
import { entityToApi, type EntityApi } from "@shared/domain/entity/entity_api";

export interface GetEntityResponseDataSuccess extends ApiOk<{
  entity: EntityApi;
}> {}

export interface GetEntityResponseDataError extends ApiErr {}

export async function GET(_request: NextRequest) {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await entityController({
      routeClient: supabase,
    });
    return applyCookies(jsonOk<GetEntityResponseDataSuccess["data"]>({ entity: entityToApi(result.entity) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
```

### With request body (POST/PUT)

When the controller needs the request body, pass `request` to the controller:

```typescript
export async function POST(request: NextRequest) {
  let routeClientResult: Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>;
  try {
    routeClientResult = await createSupabaseServerRouteClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = routeClientResult;

  try {
    const result = await entityController({
      routeClient: supabase,
      request,
    });
    return applyCookies(jsonOk<CreateEntityResponseDataSuccess["data"]>({ entity: entityToApi(result.entity) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
```

### Multiple HTTP methods in one route file

A single route file can export multiple HTTP methods (`GET`, `POST`, `PUT`, `DELETE`). Each is an independent function with its own response interfaces and try-catch blocks:

```typescript
// GET handler
export interface GetEntityResponseDataSuccess extends ApiOk<{ entity: EntityApi }> {}
export interface GetEntityResponseDataError extends ApiErr {}
export async function GET(_request: NextRequest) { ... }

// PUT handler
export interface PutEntityResponseDataSuccess extends ApiOk<{ entity: EntityApi }> {}
export interface PutEntityResponseDataError extends ApiErr {}
export async function PUT(request: NextRequest) { ... }
```

---

## Admin/cron route template

Secret validation before try-blocks. Admin client instead of route client. No `applyCookies`.

```typescript
import { NextRequest } from "next/server";
import { cleanupEntityController } from "@server/controllers/triggers/cleanup_entity_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseAdminClientOrThrow, type SupabaseAdminClient } from "@server/supabase/client_server_admin";

/**
 * POST /api/triggers/cleanup-entity
 *
 * [Description of what the trigger does].
 * Protected by CRON_SECRET. Call from EventBridge or manually.
 *
 * Returns: { deleted: number }
 */

function getCronSecret(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return request.headers.get("x-cron-secret");
}

export interface CleanupEntityResponseDataSuccess extends ApiOk<{
  deleted: number;
}> {}

export interface CleanupEntityResponseDataError extends ApiErr {}

export async function POST(request: NextRequest) {
  const secret = getCronSecret(request);
  const expectedSecret = process.env["CRON_SECRET"];

  if (!expectedSecret) {
    return jsonFail(new Error("CRON_SECRET is not configured"), 500);
  }

  if (!secret || secret !== expectedSecret) {
    return jsonFail(new Error("Unauthorized: invalid or missing CRON_SECRET"), 401);
  }

  let adminClient: SupabaseAdminClient;
  try {
    adminClient = createSupabaseAdminClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  try {
    const result = await cleanupEntityController({ adminClient });
    return jsonOk<CleanupEntityResponseDataSuccess["data"]>(result);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }
}
```

---

## Key rules

1. **No unit tests** — routes are thin; covered by E2E tests
2. **Two try-catch blocks** — first for client creation, second for controller call
3. **`applyCookies`** wraps both success and error responses (standard routes only)
4. **Domain → API conversion** — use `entityToApi(result.entity)` before `jsonOk`
5. **`routeClientResult` typing** — `Awaited<ReturnType<typeof createSupabaseServerRouteClientOrThrow>>`
6. **Error normalization** — `const err = error instanceof Error ? error : new Error(String(error))`
7. **`errorToStatus`** maps error types to HTTP status codes
8. **Admin routes** validate `CRON_SECRET` before any try-catch blocks
