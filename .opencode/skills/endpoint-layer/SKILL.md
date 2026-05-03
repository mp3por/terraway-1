---
name: endpoint-layer
description: Load this skill when creating or modifying API endpoint handlers — standard and admin/cron patterns, response interfaces, error handling, applyCookies wrapping.
---

# Endpoint Layer Patterns

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Endpoint Pattern.

## Endpoint implementation

### No tests for endpoints

Endpoints are thin HTTP boundary functions. They are NOT unit tested — they are covered by E2E tests. Endpoint logic is minimal: create client, call controller, handle errors, return JSON.

### Two endpoint patterns

| Pattern | Use case | Auth | Client | Cookies |
|---------|----------|------|--------|---------|
| **Standard** | User-facing API endpoints | Session from cookies | `createSupabaseServerEndpointClientOrThrow` | `applyCookies` wraps both success and error |
| **Admin/cron** | Background jobs, triggers | Secret-based (header) | `createSupabaseAdminClientOrThrow` | No `applyCookies` |

### Response interface naming

```typescript
export interface VerbEntityEndpointResponseDataSuccess extends ApiOk<{
  entity: EntityApi;
}> {}

export interface VerbEntityEndpointResponseDataError extends ApiErr {}
```

Examples: `RegisterUserEndpointResponseDataSuccess`, `GetProfileEndpointResponseDataSuccess`, `CleanupAnonymousUsersEndpointResponseDataSuccess`.

---

## Standard endpoint template

Two try-catch blocks. First creates the endpoint client; second calls the controller. `applyCookies` wraps both success and error responses in the second block.

```typescript
import type { NextRequest } from "next/server";
import { entityController } from "@server/controllers/entity/entity_controller";
import { type ApiErr, type ApiOk, jsonFail, jsonOk } from "@server/nextjs/api_response";
import { errorToStatus } from "@server/nextjs/error_to_status";
import { createSupabaseServerEndpointClientOrThrow } from "@server/supabase/client_server_endpoint";
import { entityToApi, type EntityApi } from "@shared/domain/entity/entity_api";

export interface GetEntityEndpointResponseDataSuccess extends ApiOk<{
  entity: EntityApi;
}> {}

export interface GetEntityEndpointResponseDataError extends ApiErr {}

export async function GET(_request: NextRequest) {
  let endpointClientResult: Awaited<ReturnType<typeof createSupabaseServerEndpointClientOrThrow>>;
  try {
    endpointClientResult = await createSupabaseServerEndpointClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = endpointClientResult;

  try {
    const result = await entityController({
      endpointClient: supabase,
    });
    return applyCookies(jsonOk<GetEntityEndpointResponseDataSuccess["data"]>({ entity: entityToApi(result.entity) }));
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
  let endpointClientResult: Awaited<ReturnType<typeof createSupabaseServerEndpointClientOrThrow>>;
  try {
    endpointClientResult = await createSupabaseServerEndpointClientOrThrow();
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }

  const { supabase, applyCookies } = endpointClientResult;

  try {
    const result = await entityController({
      endpointClient: supabase,
      request,
    });
    return applyCookies(jsonOk<CreateEntityEndpointResponseDataSuccess["data"]>({ entity: entityToApi(result.entity) }));
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return applyCookies(jsonFail(err, errorToStatus(err)));
  }
}
```

### Multiple HTTP methods in one endpoint file

A single endpoint file can export multiple HTTP methods (`GET`, `POST`, `PUT`, `DELETE`). Each is an independent function with its own response interfaces and try-catch blocks:

```typescript
// GET handler
export interface GetEntityEndpointResponseDataSuccess extends ApiOk<{ entity: EntityApi }> {}
export interface GetEntityEndpointResponseDataError extends ApiErr {}
export async function GET(_request: NextRequest) { ... }

// PUT handler
export interface PutEntityEndpointResponseDataSuccess extends ApiOk<{ entity: EntityApi }> {}
export interface PutEntityEndpointResponseDataError extends ApiErr {}
export async function PUT(request: NextRequest) { ... }
```

---

## Admin/cron endpoint template

Secret validation before try-blocks. Admin client instead of endpoint client. No `applyCookies`.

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

export interface CleanupEntityEndpointResponseDataSuccess extends ApiOk<{
  deleted: number;
}> {}

export interface CleanupEntityEndpointResponseDataError extends ApiErr {}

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
    return jsonOk<CleanupEntityEndpointResponseDataSuccess["data"]>(result);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return jsonFail(err, errorToStatus(err));
  }
}
```

---

## Key rules

1. **No unit tests** — endpoints are thin; covered by E2E tests
2. **Two try-catch blocks** — first for client creation, second for controller call
3. **`applyCookies`** wraps both success and error responses (standard endpoints only)
4. **Domain → API conversion** — use `entityToApi(result.entity)` before `jsonOk`
5. **`endpointClientResult` typing** — `Awaited<ReturnType<typeof createSupabaseServerEndpointClientOrThrow>>`
6. **Error normalization** — `const err = error instanceof Error ? error : new Error(String(error))`
7. **`errorToStatus`** maps error types to HTTP status codes
8. **Admin endpoints** validate `CRON_SECRET` before any try-catch blocks
