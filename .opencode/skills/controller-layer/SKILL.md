---
name: controller-layer
description: Load this skill when creating or modifying controllers — request parsing, body validation, auth user retrieval, service delegation, and test templates with vi.hoisted() wiring.
---

# Controller Layer Patterns

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Controller Pattern.

## Controller implementation

### Structure (one function per file)

Every controller file follows this layout:

1. **Params type** — exported, describes inputs (`endpointClient`, optionally `request` for body-parsing controllers, or `adminClient` for admin/cron controllers)
2. **Params schema** — validates params, `satisfies z.ZodType<ParamsType>`
3. **Function** — `validateWithSchemaOrThrow` as first line, parse body if needed, get user, call service, return result

### Two controller variants

| Variant | Params | Body | Auth | Example |
|---------|--------|------|------|---------|
| **Body-parsing** | `{ endpointClient, request }` | Parses `request.json()`, validates with form/body schema | Gets current user via `getCurrentAuthUserServerEndpointRepository` | `registerController`, `updateProfileController` |
| **No-body** | `{ endpointClient }` or `{ adminClient }` | None | Gets current user (if endpoint) or skips (if admin/cron) | `getProfileController`, `cleanupAnonymousUsersController` |

### Naming

Controllers are coupled to the endpoint. Endpoint name is acceptable (e.g. `mergeDataController` for `POST /api/auth/merge-data`).

### Body parsing pattern

Controllers that parse a request body use a try-catch around `request.json()`:

```typescript
let body: unknown;
try {
  body = await request.json();
} catch {
  throw new ValidationError("Invalid request body", []);
}

validateWithSchemaOrThrow(body, entityFormDataSchema, "Invalid request");
const { field1, field2 } = body as EntityFormData;
```

The body schema is either a shared form data schema from `@shared/validations/` (when shared with client forms) or a controller-specific body schema co-located in the controller directory.

### Auth user retrieval

Controllers that need the current user call `getCurrentAuthUserServerEndpointRepository` directly:

```typescript
const user = await getCurrentAuthUserServerEndpointRepository({ client: endpointClient });
```

This is the one case where controllers reach into the repository layer. Auth/identity checks like `userIsNotAnonymousOrThrow` belong in the service, not the controller.

### Admin controllers

Admin/cron controllers receive `adminClient` instead of `endpointClient` and do not parse bodies or get users:

```typescript
export type CleanupControllerParams = {
  adminClient: SupabaseAdminClient;
};
```

---

## Full implementation templates

### Body-parsing controller

```typescript
import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentAuthUserServerEndpointRepository } from "@server/repositories/user/get_current_auth_user_server_endpoint_repository";
import { updateEntityServerEndpointService } from "@server/services/entity/update_entity_server_endpoint_service";
import { type SupabaseServerEndpointClient } from "@server/supabase/client_server_endpoint";
import { ValidationError } from "@shared/errors/validation_error";
import { entityFormDataSchema, type EntityFormData } from "@shared/validations/entity_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Entity } from "@shared/domain/entity/entity";

export type UpdateEntityControllerParams = {
  endpointClient: SupabaseServerEndpointClient;
  request: NextRequest;
};

const updateEntityControllerParamsSchema = z.object({
  endpointClient: z.custom<SupabaseServerEndpointClient>((val) => val != null),
  request: z.custom<NextRequest>((val) => val != null),
}) satisfies z.ZodType<UpdateEntityControllerParams>;

export async function updateEntityController(params: UpdateEntityControllerParams): Promise<{ entity: Entity }> {
  validateWithSchemaOrThrow(params, updateEntityControllerParamsSchema, "Invalid parameters");
  const { endpointClient, request } = params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Invalid request body", []);
  }

  validateWithSchemaOrThrow(body, entityFormDataSchema, "Invalid request");

  const { field1, field2 } = body as EntityFormData;

  const user = await getCurrentAuthUserServerEndpointRepository({ client: endpointClient });

  const { entity } = await updateEntityServerEndpointService({
    field1,
    field2,
    user,
    endpointClient,
  });

  return { entity };
}
```

### No-body controller (endpoint client)

```typescript
import { z } from "zod";
import { getCurrentAuthUserServerEndpointRepository } from "@server/repositories/user/get_current_auth_user_server_endpoint_repository";
import { getEntityServerEndpointService } from "@server/services/entity/get_entity_server_endpoint_service";
import { type SupabaseServerEndpointClient } from "@server/supabase/client_server_endpoint";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Entity } from "@shared/domain/entity/entity";

export type GetEntityControllerParams = {
  endpointClient: SupabaseServerEndpointClient;
};

const getEntityControllerParamsSchema = z.object({
  endpointClient: z.custom<SupabaseServerEndpointClient>((val) => val != null),
}) satisfies z.ZodType<GetEntityControllerParams>;

export async function getEntityController(params: GetEntityControllerParams): Promise<{ entity: Entity }> {
  validateWithSchemaOrThrow(params, getEntityControllerParamsSchema, "Invalid parameters");
  const { endpointClient } = params;

  const user = await getCurrentAuthUserServerEndpointRepository({ client: endpointClient });

  const entity = await getEntityServerEndpointService({
    endpointClient,
    user,
  });

  return { entity };
}
```

### Admin/cron controller

```typescript
import { z } from "zod";
import { cleanupEntityAdminService } from "@server/services/triggers/cleanup_entity_admin_service";
import { SupabaseAdminClient } from "@server/supabase/client_server_admin";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type CleanupEntityControllerParams = {
  adminClient: SupabaseAdminClient;
};

export const cleanupEntityControllerParamsSchema = z.object({
  adminClient: z.custom<SupabaseAdminClient>((val) => val != null),
}) satisfies z.ZodType<CleanupEntityControllerParams>;

export async function cleanupEntityController(params: CleanupEntityControllerParams): Promise<{ deleted: number }> {
  validateWithSchemaOrThrow(params, cleanupEntityControllerParamsSchema, "Invalid parameters");
  const { adminClient } = params;

  return cleanupEntityAdminService({ adminClient });
}
```

---

## Testing controllers

### vi.hoisted() + vi.mock() wiring pattern

Controllers are tested by mocking their service(s) and `getCurrentAuthUserServerEndpointRepository`. The pattern is the same as services:

1. **Domain fixtures** — construct real domain instances BEFORE mocks
2. **`vi.hoisted()`** — declare mock functions
3. **`vi.mock()`** — wire each mock to its module path
4. **Import SUT** — import the controller AFTER mocks

```typescript
/// <reference types="vitest/globals" />
/**
 * controllerName Tests
 *
 * Tests the controller that [does what].
 * Mocks: getCurrentAuthUserServerEndpointRepository, serviceFunction
 * Verifies:
 * - [Key behavior 1]
 * - [Key behavior 2]
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { ValidationError } from "@shared/errors/validation_error";

// Domain fixtures — constructed BEFORE mocks
const mockUser = new AuthUser({
  id: "user-1",
  aud: "authenticated",
  userMetadata: {},
  createdAt: new Date("2024-01-01"),
  email: "user@test.com",
  phone: null,
  role: null,
  updatedAt: null,
  confirmedAt: null,
  emailConfirmedAt: null,
  phoneConfirmedAt: null,
  lastSignInAt: null,
  isAnonymous: false,
  isSsoUser: null,
  identities: [{ provider: "email" }],
  newEmail: null,
});

const fakeEndpointClient = {} as never;

// Hoist mock functions
const { mockGetUser, mockService } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockService: vi.fn(),
}));

// Wire mocks to module paths
vi.mock("@server/repositories/user/get_current_auth_user_server_endpoint_repository", () => ({
  getCurrentAuthUserServerEndpointRepository: mockGetUser,
}));

vi.mock("@server/services/entity/get_entity_server_endpoint_service", () => ({
  getEntityServerEndpointService: mockService,
}));

// Import SUT after mocks
import { getEntityController } from "./get_entity_controller";
```

### Request helpers for body-parsing controllers

```typescript
function makeRequest(body: unknown): { json: () => Promise<unknown>; nextUrl: { origin: string } } {
  return {
    json: vi.fn().mockResolvedValue(body),
    nextUrl: { origin: "https://app.foodobox.com" },
  } as never;
}

function makeInvalidRequest(): { json: () => Promise<never>; nextUrl: { origin: string } } {
  return {
    json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
    nextUrl: { origin: "https://app.foodobox.com" },
  } as never;
}
```

### Real validation schemas are exercised

Unlike services where repos are mocked, controller tests exercise the real body validation schemas (from `@shared/validations/` or co-located). This means invalid body data actually triggers `ValidationError`.

### Fake clients

```typescript
const fakeEndpointClient = {} as never;
const fakeAdminClient = {} as never;
```

### Standard test groups — body-parsing controller

```typescript
describe("updateEntityController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue({ entity: mockEntity });
  });

  // Happy path
  it("returns { entity } from service", async () => {
    const result = await updateEntityController({
      endpointClient: fakeEndpointClient,
      request: makeRequest({ field1: "value", field2: "value" }) as never,
    });
    expect(result).toEqual({ entity: mockEntity });
  });

  // Delegation — service called with correct params
  it("calls service with parsed body fields, user, and endpointClient", async () => {
    await updateEntityController({
      endpointClient: fakeEndpointClient,
      request: makeRequest({ field1: "value", field2: "value" }) as never,
    });
    expect(mockService).toHaveBeenCalledWith({
      field1: "value",
      field2: "value",
      user: mockUser,
      endpointClient: fakeEndpointClient,
    });
  });

  // Auth delegation
  it("gets the current user from endpoint client", async () => {
    await updateEntityController({
      endpointClient: fakeEndpointClient,
      request: makeRequest({ field1: "value", field2: "value" }) as never,
    });
    expect(mockGetUser).toHaveBeenCalledWith({ client: fakeEndpointClient });
  });

  // Invalid body (schema validation fails)
  it("throws ValidationError on invalid body (missing fields)", async () => {
    await expect(
      updateEntityController({
        endpointClient: fakeEndpointClient,
        request: makeRequest({}) as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  // Unparseable body (JSON parse fails)
  it("throws ValidationError when request.json() fails", async () => {
    await expect(
      updateEntityController({
        endpointClient: fakeEndpointClient,
        request: makeInvalidRequest() as never,
      })
    ).rejects.toThrow(ValidationError);
  });

  // Invalid controller params
  it("throws ValidationError on invalid controller params", async () => {
    await expect(
      updateEntityController({ endpointClient: null, request: null } as never)
    ).rejects.toThrow(ValidationError);
  });
});
```

### Standard test groups — no-body controller

```typescript
describe("getEntityController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(mockUser);
    mockService.mockResolvedValue(mockEntity);
  });

  it("returns { entity } from service", async () => { ... });
  it("gets the current user from endpoint client", async () => { ... });
  it("calls service with endpointClient and user", async () => { ... });
  it("throws when auth fails", async () => { ... });
  it("throws ValidationError on invalid params", async () => { ... });
});
```

### Standard test groups — admin controller

```typescript
describe("cleanupEntityController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockService.mockResolvedValue({ deleted: 5 });
  });

  it("returns { deleted } from service", async () => { ... });
  it("calls service with adminClient", async () => { ... });
  it("propagates service errors", async () => { ... });
  it("throws ValidationError on invalid params", async () => { ... });
});
```

---

## Key rules

1. **One function per file** — file name is snake_case, function name is camelCase
2. **Params validation first** — `validateWithSchemaOrThrow` as first line, never use return value
3. **Body parsing in try-catch** — throw `ValidationError("Invalid request body", [])` on parse failure
4. **Real validation schemas exercised** — controller tests do NOT mock body schemas
5. **Auth in controllers, auth checks in services** — controllers call `getCurrentAuthUserServerEndpointRepository`; identity checks like `userIsNotAnonymousOrThrow` belong in the service
6. **vi.hoisted() ordering** — domain fixtures before hoisted block, hoisted block before vi.mock(), import SUT last
7. **Two request helpers** — `makeRequest(body)` for valid JSON, `makeInvalidRequest()` for parse failure
8. **Fake clients** — `{} as never` since services are mocked
