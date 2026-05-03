---
name: fe-service-layer
description: Load this skill when creating or modifying browser services — API calls, discriminated union returns, best-effort patterns, SupabaseBrowserClient injection, and test templates with vi.hoisted() wiring.
---

# Frontend Service Layer Patterns

Full reference: `docs/engineering/CODING_STANDARDS_FRONT_END.md` § Service responsibilities, Where services live.

> **Scope**: This skill covers **browser services** in `src/lib/client/`. For backend services (`_server_endpoint`, `_admin`), load the `service-layer` skill instead.

## Browser service implementation

### Structure (one function per file)

Every browser service file follows this layout:

1. **Result type** — exported discriminated union (`{ success: true; ... } | { success: false; error: string }`) or `void` for best-effort functions
2. **Params interface** — describes all inputs (form data, flags, injected clients)
3. **Params schema** — validates params, `satisfies z.ZodType<ParamsInterface>`. Composes business fields from shared schemas via `.shape.fieldName`
4. **Function** — `validateWithSchemaOrThrow` as first line, destructure params, try/catch around API call, return discriminated result

### File and function naming

| Pattern | File (snake_case) | Function (camelCase) |
|---------|-------------------|----------------------|
| API action | `register_handler_browser.ts` | `performRegister` |
| Best-effort helper | `merge_data_browser.ts` | `mergeDataWithToken` |
| Supabase action | `login_handler_browser.ts` | `performLogin` |

**One function per file** is the target pattern. Existing multi-function files (e.g. `login_handler_browser.ts`) are tech debt — new services must use one function per file.

### Error handling patterns

Browser services use **two distinct error strategies**:

**1. Discriminated union (primary pattern)** — For user-facing actions where the component needs to display success/failure:

```typescript
export type PerformRegisterResult = { success: true } | { success: false; error: string };

export async function performRegister(parameters: PerformRegisterParams): Promise<PerformRegisterResult> {
  validateWithSchemaOrThrow(parameters, performRegisterParamsSchema, "Invalid parameters");
  const { data } = parameters;

  try {
    await apiClient.post("/api/auth/register", { email: data.email, fullName: data.fullName });
    return { success: true };
  } catch (err) {
    return { success: false, error: getApiErrorMessage(err) };
  }
}
```

**2. Best-effort (secondary pattern)** — For side-effect operations that should not block the main flow:

```typescript
export async function mergeDataWithToken(parameters: MergeDataWithTokenParams): Promise<void> {
  validateWithSchemaOrThrow(parameters, mergeDataWithTokenParamsSchema, "Invalid parameters");
  const { token } = parameters;

  try {
    await apiClient.post("/api/auth/merge-data", { token });
  } catch {
    // best-effort — swallow error
  }
}
```

### API client usage

Browser services call backend API endpoints via `apiClient` (axios instance) from `@client/api/client`:

```typescript
import { apiClient, getApiErrorMessage } from "@client/api/client";

// POST with body
await apiClient.post("/api/auth/register", { email, fullName });

// POST without body
const res = await apiClient.post<{ data: { token: string } }>("/api/auth/merge-token");
const token = res.data.data.token;

// Error extraction
catch (err) {
  return { success: false, error: getApiErrorMessage(err) };
}
```

### Supabase browser client injection

When a service needs to call Supabase directly (e.g. `signInWithPassword`), the component passes the browser client as a param:

```typescript
import { SupabaseBrowserClient } from "@client/supabase/client_browser";

interface PerformLoginParams {
  data: LoginFormData;
  isAnonymous: boolean;
  supabase: SupabaseBrowserClient;
}

const performLoginParamsSchema = z.object({
  data: loginFormDataSchema,
  isAnonymous: z.boolean(),
  supabase: z.custom<SupabaseBrowserClient>((val) => val != null),
}) satisfies z.ZodType<PerformLoginParams>;
```

### Consuming API responses with domain models

When an API endpoint returns a domain entity, use the `*FromApi` function to reconstruct the domain instance:

```typescript
import { profileFromApi, type ProfileApi } from "@shared/domain/profile/profile_api";

const res = await apiClient.get<{ data: { profile: ProfileApi } }>("/api/profile");
const profile = profileFromApi(res.data.data.profile);
// profile is now a Profile instance with Date fields parsed
```

### Params schema composition

Compose business field validations from shared schemas; define service-specific fields inline:

```typescript
import { registerFormDataSchema } from "@shared/validations/register_form_data_schema";

const performRegisterParamsSchema = z.object({
  data: registerFormDataSchema,                    // composed from shared schema
}) satisfies z.ZodType<PerformRegisterParams>;
```

**Do not** use `.shape.fieldName` for non-business fields (supabase, flags) — those are service-specific.

---

## Full implementation template

```typescript
/**
 * <Action> handler — <brief description of what it does>.
 */

import z from "zod";
import { apiClient, getApiErrorMessage } from "@client/api/client";
import { type EntityFormData, entityFormDataSchema } from "@shared/validations/entity_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type PerformActionResult = { success: true } | { success: false; error: string };

interface PerformActionParams {
  data: EntityFormData;
}

const performActionParamsSchema = z.object({
  data: entityFormDataSchema,
}) satisfies z.ZodType<PerformActionParams>;

export async function performAction(parameters: PerformActionParams): Promise<PerformActionResult> {
  validateWithSchemaOrThrow(parameters, performActionParamsSchema, "Invalid parameters");
  const { data } = parameters;

  try {
    await apiClient.post("/api/entity/action", { name: data.name });
    return { success: true };
  } catch (err) {
    return { success: false, error: getApiErrorMessage(err) };
  }
}
```

---

## Testing browser services

### vi.hoisted() + vi.mock() wiring pattern

Browser services are tested by mocking `apiClient`, `getApiErrorMessage`, and any other external dependencies. The pattern:

1. **`vi.hoisted()`** — declare mock functions in a hoisted block
2. **`vi.mock()`** — wire each mock to its module path
3. **`vi.mock()` for `validateWithSchemaOrThrow`** — spy-wrap with real implementation so validation actually runs
4. **Import SUT** — import the service under test AFTER mocks are wired

```typescript
/// <reference types="vitest/globals" />
/**
 * <Action> handler unit tests
 *
 * Covers performAction: params are validated first, apiClient.post is called
 * with the correct URL and body, success returns a discriminated success result,
 * API failures return an error string via getApiErrorMessage, and invalid params
 * throw before any network call.
 */

const { mockApiClientPost, mockGetApiErrorMessage } = vi.hoisted(() => ({
  mockApiClientPost: vi.fn(),
  mockGetApiErrorMessage: vi.fn(),
}));

vi.mock("@client/api/client", () => ({
  apiClient: { post: mockApiClientPost },
  getApiErrorMessage: mockGetApiErrorMessage,
}));

vi.mock("@shared/zod/validate_with_schema", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@shared/zod/validate_with_schema")>();
  return {
    validateWithSchemaOrThrow: vi.fn().mockImplementation(mod.validateWithSchemaOrThrow),
  };
});

import { ValidationError } from "@shared/errors/validation_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import { type EntityFormData } from "@shared/validations/entity_form_data_schema";
import { performAction } from "./action_handler_browser";
```

### Standard test groups

```typescript
describe("performAction", () => {
  const data: EntityFormData = { name: "Test" };
  const params = { data };

  beforeEach(() => {
    mockApiClientPost.mockReset();
    mockGetApiErrorMessage.mockReset();
    vi.mocked(validateWithSchemaOrThrow).mockClear();
  });

  // Happy path
  it("returns { success: true } when API call succeeds", async () => {
    mockApiClientPost.mockResolvedValue(undefined);
    const result = await performAction(params);
    expect(result).toEqual({ success: true });
  });

  // Delegation
  it("calls apiClient.post with correct URL and body", async () => {
    mockApiClientPost.mockResolvedValue(undefined);
    await performAction(params);
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/entity/action", { name: "Test" });
  });

  // Error handling
  it("returns { success: false, error } when API call fails", async () => {
    const err = new Error("Request failed");
    mockApiClientPost.mockRejectedValue(err);
    mockGetApiErrorMessage.mockReturnValue("Could not perform action");
    const result = await performAction(params);
    expect(result).toEqual({ success: false, error: "Could not perform action" });
  });

  it("calls getApiErrorMessage with the caught error on failure", async () => {
    const err = new Error("Network");
    mockApiClientPost.mockRejectedValue(err);
    mockGetApiErrorMessage.mockReturnValue("msg");
    await performAction(params);
    expect(mockGetApiErrorMessage).toHaveBeenCalledWith(err);
  });

  // Validation
  it("calls validateWithSchemaOrThrow with params, schema, and default message", async () => {
    mockApiClientPost.mockResolvedValue(undefined);
    await performAction(params);
    expect(validateWithSchemaOrThrow).toHaveBeenCalledWith(params, expect.any(Object), "Invalid parameters");
  });

  it("throws ValidationError for invalid params without calling the API", async () => {
    await expect(performAction({ data: {} as never })).rejects.toThrow(ValidationError);
    expect(mockApiClientPost).not.toHaveBeenCalled();
  });
});
```

### Best-effort function tests

For best-effort functions, verify they swallow errors instead of returning them:

```typescript
describe("mergeDataWithToken", () => {
  it("calls apiClient.post with correct URL and body", async () => {
    mockApiClientPost.mockResolvedValue(undefined);
    await mergeDataWithToken({ token: "token-xyz" });
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-data", { token: "token-xyz" });
  });

  it("does not throw when apiClient.post rejects", async () => {
    mockApiClientPost.mockRejectedValue(new Error("Merge failed"));
    await expect(mergeDataWithToken({ token: "token" })).resolves.toBeUndefined();
  });
});
```

### Supabase mock pattern

When a service uses `SupabaseBrowserClient`, pass a mock object with the needed methods:

```typescript
const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

const result = await performLogin({ data, isAnonymous: false, supabase });

expect(mockSignInWithPassword).toHaveBeenCalledWith({
  email: "test@example.com",
  password: "password123",
});
```

---

## Key rules

1. **One function per file** — file name is snake_case, function name is camelCase. Multi-function files are tech debt.
2. **Params validation first** — `validateWithSchemaOrThrow` as first line, never use return value
3. **Discriminated union returns** — `{ success: true; ... } | { success: false; error: string }` for user-facing actions
4. **Best-effort for side effects** — catch and swallow errors for non-critical operations
5. **`apiClient` + `getApiErrorMessage`** — use `@client/api/client` for HTTP calls and error extraction
6. **Client injection** — pass `SupabaseBrowserClient` as a param, never import the singleton
7. **Spy-wrap `validateWithSchemaOrThrow`** — use `vi.fn().mockImplementation(mod.validateWithSchemaOrThrow)` so real validation runs in tests
8. **Never throw for expected auth failures** — return `{ success: false, error }` instead; let the component decide how to display it
