---
name: service-layer
description: Load this skill when creating or modifying backend services (server-endpoint and admin) — business logic orchestration, params schema composition, dependency injection, and test templates with vi.hoisted() wiring.
---

# Service Layer Patterns (Backend)

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Service Client Type Suffix, Dictionary Parameters.

> **Scope**: This skill covers **backend services** (`_server_endpoint` and `_admin`) in `src/lib/server/services/`. For browser services in `src/lib/client/`, load the `fe-service-layer` skill instead.

## Service implementation

### Structure (one function per file)

Every service file follows this layout:

1. **Params type** — exported, describes all inputs (domain objects, client(s), business fields)
2. **Params schema** — validates params, `satisfies z.ZodType<ParamsType>`. Composes business fields from shared schemas via `.shape.fieldName`
3. **Function** — `validateWithSchemaOrThrow` as first line, destructure params, auth checks if needed, business logic, return result

### Client suffix

Services include a context suffix indicating where they are invoked:

| Suffix | Context | Typical caller |
|--------|---------|----------------|
| `_server_endpoint` | Endpoint handlers | Controllers in API endpoints |
| `_admin` | Admin operations | Cron controllers, other services |

### Params schema composition

Compose business field validations from shared schemas to keep rules in sync between client forms and server services:

```typescript
import { registerFormDataSchema } from "@shared/validations/register_form_data_schema";

export const registerServerEndpointServiceParamsSchema = z.object({
  // Business fields — composed from shared schema
  email: registerFormDataSchema.shape.email,
  fullName: registerFormDataSchema.shape.fullName,
  // Service-specific fields — defined inline
  user: authUserSchema,
  endpointClient: z.custom<SupabaseServerEndpointClient>((val) => val != null),
  emailRedirectTo: z.string().min(1, "Email redirect URL is required"),
}) satisfies z.ZodType<RegisterServerEndpointServiceParams>;
```

**Do not** use `.shape.fieldName` for non-business fields (user, client, adminClient) — those are service-specific.

### Auth checks

When a service requires a non-anonymous user, call `userIsNotAnonymousOrThrow` (from `@shared/auth/user_is_anonymous`) after validation. When a service requires an anonymous user, call `userIsAnonymousOrThrow`. Auth checks are business rules and belong in the service, not the controller.

### Domain instance updates

To derive a new domain instance from an existing one, use `updateFrozen(base, patch)` from `@shared/immutable/immutable`. Never mutate in place.

### Optimistic update with rollback

When a service performs multiple writes that should be atomic-ish:

```typescript
// 1. Read current state
const before = await getEntityRepository({ ... });

// 2. Optimistic write
const optimisticWrite = new EntityWrite({ ...before, ...changes });
await updateEntityRepository({ data: optimisticWrite, ... });

// 3. Secondary write with rollback on failure
try {
  await secondaryOperation({ ... });
} catch (error) {
  const rollbackWrite = new EntityWrite({ ...before });
  await updateEntityRepository({ data: rollbackWrite, ... });
  throw error;
}
```

---

## Full implementation template

```typescript
import { z } from "zod";
import { getEntityByIdServerEndpointRepository } from "@server/repositories/entity/get_entity_by_id_server_endpoint_repository";
import { updateEntityServerEndpointRepository } from "@server/repositories/entity/update_entity_server_endpoint_repository";
import { SupabaseServerEndpointClient } from "@server/supabase/client_server_endpoint";
import { userIsNotAnonymousOrThrow } from "@shared/auth/user_is_anonymous";
import { authUserSchema } from "@shared/domain/auth_user/auth_user";
import { EntityWrite } from "@shared/domain/entity/entity_write";
import { entityFormDataSchema } from "@shared/validations/entity_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Entity } from "@shared/domain/entity/entity";

export type UpdateEntityServerEndpointServiceParams = {
  name: string;
  user: AuthUser;
  endpointClient: SupabaseServerEndpointClient;
};

export const updateEntityServerEndpointServiceParamsSchema = z.object({
  name: entityFormDataSchema.shape.name,
  user: authUserSchema,
  endpointClient: z.custom<SupabaseServerEndpointClient>((val) => val != null),
}) satisfies z.ZodType<UpdateEntityServerEndpointServiceParams>;

export async function updateEntityServerEndpointService(
  params: UpdateEntityServerEndpointServiceParams
): Promise<{ entity: Entity }> {
  validateWithSchemaOrThrow(params, updateEntityServerEndpointServiceParamsSchema, "Invalid parameters");
  const { name, user, endpointClient } = params;

  userIsNotAnonymousOrThrow({ user });

  const existing = await getEntityByIdServerEndpointRepository({
    entityId: user.id,
    client: endpointClient,
  });

  const entityWrite = new EntityWrite({ ...existing, name });
  await updateEntityServerEndpointRepository({
    entityId: user.id,
    data: entityWrite,
    client: endpointClient,
  });

  const updated = await getEntityByIdServerEndpointRepository({
    entityId: user.id,
    client: endpointClient,
  });

  return { entity: updated };
}
```

---

## Testing services

### vi.hoisted() + vi.mock() wiring pattern

Services are tested by mocking all their dependencies (repositories, providers, other services, Node built-ins). The pattern:

1. **`vi.hoisted()`** — declare all mock functions in a hoisted block so they're available in `vi.mock()` factories
2. **`vi.mock()`** — wire each mock to its module path
3. **Import SUT** — import the service under test AFTER mocks are wired

```typescript
/// <reference types="vitest/globals" />
/**
 * functionName Tests
 *
 * Tests the service that [does what].
 * Mocks: [list all mocked dependencies]
 * Verifies:
 * - [Key behavior 1]
 * - [Key behavior 2]
 * - Throws ValidationError on invalid params
 */
import { AuthUser } from "@shared/domain/auth_user/auth_user";
import { ValidationError } from "@shared/errors/validation_error";

// Domain fixtures — constructed BEFORE mocks
const mockProfile = new Profile({
  id: "user-1",
  fullName: "Test User",
  avatarUrl: null,
  email: "user@test.com",
  needsPassword: false,
  lastActivityAt: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
});

// 1. Hoist mock functions
const { mockGetProfile, mockUpdateProfile, mockGetCurrentUser } = vi.hoisted(() => ({
  mockGetProfile: vi.fn(),
  mockUpdateProfile: vi.fn().mockResolvedValue(undefined),
  mockGetCurrentUser: vi.fn(),
}));

// 2. Wire mocks to module paths
vi.mock("@server/repositories/profile/get_profile_by_id_server_endpoint_repository", () => ({
  getProfileByIdServerEndpointRepository: mockGetProfile,
}));

vi.mock("@server/repositories/profile/update_profile_server_endpoint_repository", () => ({
  updateProfileServerEndpointRepository: mockUpdateProfile,
}));

vi.mock("@server/repositories/user/get_current_auth_user_server_endpoint_repository", () => ({
  getCurrentAuthUserServerEndpointRepository: mockGetCurrentUser,
}));

// 3. Import SUT after mocks
import { updateEntityServerEndpointService } from "./update_entity_server_endpoint_service";
```

### Factory helpers for AuthUser

Every service test that needs an AuthUser must provide ALL fields (16+). Use factory helpers:

```typescript
function makeAnonUser(): AuthUser {
  return new AuthUser({
    id: "anon-user-1",
    aud: "authenticated",
    userMetadata: {},
    createdAt: new Date("2024-01-01"),
    email: null,
    phone: null,
    role: null,
    updatedAt: null,
    confirmedAt: null,
    emailConfirmedAt: null,
    phoneConfirmedAt: null,
    lastSignInAt: null,
    isAnonymous: true,
    isSsoUser: null,
    identities: [],
    newEmail: null,
  });
}

function makeNonAnonUser(): AuthUser {
  return new AuthUser({
    id: "real-user-1",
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
}
```

### Fake clients

Services receive Supabase clients as params, but since repositories are mocked, the clients are never actually called:

```typescript
const fakeEndpointClient = {} as never;
const fakeAdminClient = {} as never;
```

### Call order testing

When verifying side effects happen in the correct sequence, use a shared `callOrder` array:

```typescript
const callOrder: string[] = [];

beforeEach(() => {
  callOrder.length = 0;
  mockGetProfile.mockImplementation(async () => {
    callOrder.push("getProfile");
    return mockProfile;
  });
  mockUpdateProfile.mockImplementation(async () => {
    callOrder.push("updateProfile");
  });
});

it("calls getProfile before updateProfile", async () => {
  await service({ ... });
  expect(callOrder).toEqual(["getProfile", "updateProfile"]);
});
```

### Rollback testing

When a service has optimistic update + rollback logic:

```typescript
it("rolls back profile on auth update failure", async () => {
  mockUpdateAuthUser.mockRejectedValueOnce(new Error("Auth failed"));

  await expect(service({ ... })).rejects.toThrow("Auth failed");

  // updateProfile called twice: optimistic + rollback
  expect(mockUpdateProfile).toHaveBeenCalledTimes(2);
  // Rollback restores original values
  const rollbackCall = mockUpdateProfile.mock.calls[1]?.[0];
  expect(rollbackCall.data.email).toBe(null); // original value
});
```

### Standard test groups

```typescript
describe("serviceName", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProfile.mockResolvedValue(mockProfile);
    // ... set up default happy-path mocks
  });

  // Happy path
  it("returns the expected result", async () => { ... });

  // Delegation assertions
  it("calls repository with correct params", async () => { ... });

  // Auth checks
  it("throws UserMustNotBeAnonymousError when user is anonymous", async () => { ... });

  // Error propagation
  it("propagates repository errors", async () => { ... });

  // Rollback (when applicable)
  it("rolls back on failure", async () => { ... });

  // Validation
  it("throws ValidationError on invalid params", async () => {
    await expect(service({ ...invalidParams } as never)).rejects.toThrow(ValidationError);
  });
});
```

---

## Key rules

1. **One function per file** — file name is snake_case, function name is camelCase
2. **Params validation first** — `validateWithSchemaOrThrow` as first line, never use return value
3. **Compose shared field validations** — use `sharedSchema.shape.fieldName` for business fields
4. **Client injection** — services receive Supabase client(s) as params, never create them internally
5. **Auth checks in services** — `userIsNotAnonymousOrThrow` / `userIsAnonymousOrThrow` are business rules
6. **vi.hoisted() ordering** — domain fixtures before hoisted block, hoisted block before vi.mock(), import SUT last
7. **Factory helpers** — provide ALL AuthUser fields; never use partial objects
8. **Fake clients** — `{} as never` since mocked dependencies don't call them
