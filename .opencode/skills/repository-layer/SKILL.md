---
name: repository-layer
description: Load this skill when creating or modifying repositories and providers — CRUD patterns, Supabase query chains, mock client factories, and test templates.
---

# Repository & Provider Layer Patterns

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Repository Patterns, Provider Client Type Suffix.

## Repository implementation

### Structure (one function per file)

Every repository file follows this layout:

1. **Params type** — exported, describes all inputs
2. **Params schema** — validates params, `satisfies z.ZodType<ParamsType>`
3. **Function** — `validateWithSchemaOrThrow` as first line, destructure params, execute query, handle error, return mapped result

### Client suffix

File and function names include a suffix for the required Supabase client:

| Suffix | Client type | Import from |
|--------|-------------|-------------|
| `_server_endpoint` | `SupabaseServerEndpointClient` | `@server/supabase/client_server_endpoint` |
| `_browser` | `SupabaseBrowserClient` | `@client/supabase/client_browser` |
| `_admin` | `SupabaseAdminClient` | `@server/supabase/client_server_admin` |

### Params schema rules

- Client field: `z.custom<ClientType>((val) => val != null)`
- String IDs: `z.string().min(1, "Description")`
- Domain write models: use the write model's instance schema (e.g. `mergeTokenWriteSchema`)
- Domain instances: use `z.instanceof(Entity)` for read models passed as params

---

## CRUD Templates

### GET (single row)

Pattern: `from -> select -> eq -> single`. Throws `NotFoundError` on `PGRST116`.

```typescript
import { z } from "zod";
import { SupabaseServerEndpointClient } from "@server/supabase/client_server_endpoint";
import { entityFromDatabase } from "@shared/domain/entity/entity";
import { NotFoundError } from "@shared/errors/not_found_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import type { Entity } from "@shared/domain/entity/entity";

export type GetEntityByIdServerEndpointRepositoryParams = {
  entityId: string;
  client: SupabaseServerEndpointClient;
};

export const getEntityByIdServerEndpointRepositoryParamsSchema = z.object({
  entityId: z.string().min(1, "Entity ID is required"),
  client: z.custom<SupabaseServerEndpointClient>((val) => val != null),
}) satisfies z.ZodType<GetEntityByIdServerEndpointRepositoryParams>;

export async function getEntityByIdServerEndpointRepository(
  params: GetEntityByIdServerEndpointRepositoryParams
): Promise<Entity> {
  validateWithSchemaOrThrow(params, getEntityByIdServerEndpointRepositoryParamsSchema, "Invalid parameters");
  const { entityId, client } = params;
  const { data: row, error } = await client.from("entities").select("*").eq("id", entityId).single();

  if (error) {
    if (error.code === "PGRST116") {
      throw new NotFoundError("Entity not found");
    }
    throw error;
  }

  return entityFromDatabase(row);
}
```

### FIND (list/query)

Pattern: `from -> select -> eq` (no `.single()`). Returns `Entity[]`.

```typescript
export async function findEntitiesByUserIdServerEndpointRepository(
  params: FindEntitiesByUserIdServerEndpointRepositoryParams
): Promise<Entity[]> {
  validateWithSchemaOrThrow(params, findEntitiesByUserIdServerEndpointRepositoryParamsSchema, "Invalid parameters");
  const { userId, client } = params;
  const { data: rows, error } = await client.from("entities").select("*").eq("user_id", userId);

  if (error) {
    throw error;
  }

  return (rows ?? []).map(entityFromDatabase);
}
```

### FIND via RPC

Pattern: `rpc("function_name")`. Returns primitive array or `Entity[]`.

```typescript
export async function findInactiveUserIdsAdminRepository(
  params: FindInactiveUserIdsAdminRepositoryParams
): Promise<string[]> {
  validateWithSchemaOrThrow(params, findInactiveUserIdsAdminRepositoryParamsSchema, "Invalid parameters");
  const { adminClient } = params;
  const { data, error } = await adminClient.rpc("get_inactive_user_ids");

  if (error) {
    throw error;
  }

  return (data ?? []) as string[];
}
```

### CREATE (insert returning)

Pattern: `from -> insert -> select -> single`. Returns the new `Entity`.

```typescript
import { type EntityWrite, entityWriteSchema, entityWriteToDatabaseCreate } from "@shared/domain/entity/entity_write";

export async function createEntityAdminRepository(
  params: CreateEntityAdminRepositoryParams
): Promise<Entity> {
  validateWithSchemaOrThrow(params, createEntityAdminRepositoryParamsSchema, "Invalid parameters");
  const { entityWrite, adminClient } = params;
  const insertRow = entityWriteToDatabaseCreate(entityWrite);
  const { data: row, error } = await adminClient.from("entities").insert(insertRow).select().single();

  if (error) {
    throw error;
  }

  return entityFromDatabase(row);
}
```

### UPDATE

Pattern: `from -> update -> eq`. Returns `void`.

```typescript
import { type EntityWrite, entityWriteSchema, entityWriteToDatabase } from "@shared/domain/entity/entity_write";

export async function updateEntityServerEndpointRepository(
  params: UpdateEntityServerEndpointRepositoryParams
): Promise<void> {
  validateWithSchemaOrThrow(params, updateEntityServerEndpointRepositoryParamsSchema, "Invalid parameters");
  const { entityId, data, client } = params;
  const updates = entityWriteToDatabase(data);

  const { error } = await client.from("entities").update(updates).eq("id", entityId);

  if (error) {
    throw error;
  }
}
```

### DELETE

Pattern: `from -> delete -> eq`. Returns `void`.

```typescript
export async function deleteEntityByIdAdminRepository(
  params: DeleteEntityByIdAdminRepositoryParams
): Promise<void> {
  validateWithSchemaOrThrow(params, deleteEntityByIdAdminRepositoryParamsSchema, "Invalid parameters");
  const { entityId, adminClient } = params;
  const { error } = await adminClient.from("entities").delete().eq("id", entityId);

  if (error) {
    throw error;
  }
}
```

---

## Provider implementation

Providers follow the same scaffold as repositories but interact with **Supabase Storage** or external APIs instead of database tables.

### Key differences from repositories

- **Grouped by domain** (like services), not by entity
- May be **best-effort** (catch and ignore errors) or **throw-on-failure** depending on use case
- Return **primitives** (string URL, void) rather than domain objects
- Interact with `client.storage.from(bucketId)` instead of `client.from(tableName)`

### Best-effort provider (catch and ignore)

```typescript
export async function deleteUserScopedDataAdminProvider(
  params: DeleteUserScopedDataAdminProviderParams
): Promise<void> {
  validateWithSchemaOrThrow(params, paramsSchema, "Invalid parameters");
  const { adminClient, userId } = params;
  for (const bucketId of BUCKET_IDS) {
    try {
      const { data: files, error: listError } = await adminClient.storage.from(bucketId).list(userId);
      if (listError) continue;
      if (files && files.length > 0) {
        const paths = files.filter((f) => Boolean(f.name)).map((f) => `${userId}/${f.name}`);
        if (paths.length > 0) {
          await adminClient.storage.from(bucketId).remove(paths);
        }
      }
    } catch {
      // Best-effort: ignore errors
    }
  }
}
```

### Throw-on-failure provider

```typescript
export async function replaceAvatarServerEndpointProvider(
  params: ReplaceAvatarServerEndpointProviderParams
): Promise<string> {
  validateWithSchemaOrThrow(params, paramsSchema, "Invalid parameters");
  const { endpointClient, userId, file } = params;

  const fileExt = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const filePath = `${userId}/avatar.${fileExt}`;

  const { error: removeError } = await endpointClient.storage.from(BUCKET).remove(oldPaths);
  if (removeError) throw removeError;

  const { error: uploadError } = await endpointClient.storage.from(BUCKET).upload(filePath, file, { upsert: true });
  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = endpointClient.storage.from(BUCKET).getPublicUrl(filePath);
  return `${publicUrl}?t=${Date.now()}`;
}
```

---

## Testing repositories

### Mock client factories

Each test defines its own `makeMockClient()` tailored to the exact Supabase query chain. There are 6 distinct shapes:

#### SELECT single (get)

```typescript
function makeMockClient({ data = validRow, error = null }: { data?: unknown; error?: unknown } = {}) {
  const single = vi.fn().mockResolvedValue({ data, error });
  const eq = vi.fn().mockReturnValue({ single });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  return { from, select, eq, single };
}
```

#### SELECT list (find, no single)

```typescript
function makeMockClient({ data = [validRow], error = null }: { data?: unknown; error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ data, error });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  return { from, select, eq };
}
```

#### INSERT returning (create)

```typescript
function makeMockAdminClient({ data = validRow, error = null }: { data?: unknown; error?: unknown } = {}) {
  const single = vi.fn().mockResolvedValue({ data, error });
  const select = vi.fn().mockReturnValue({ single });
  const insert = vi.fn().mockReturnValue({ select });
  const from = vi.fn().mockReturnValue({ insert });
  return { from, insert, select, single };
}
```

#### UPDATE

```typescript
function makeMockClient({ error = null }: { error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ error });
  const update = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ update });
  return { from, update, eq };
}
```

#### DELETE

```typescript
function makeMockAdminClient({ error = null }: { error?: unknown } = {}) {
  const eq = vi.fn().mockResolvedValue({ error });
  const del = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ delete: del });
  return { from, delete: del, eq };
}
```

#### RPC

```typescript
function makeMockAdminClient({ data = ["id-1", "id-2"], error = null }: { data?: unknown; error?: unknown } = {}) {
  const rpc = vi.fn().mockResolvedValue({ data, error });
  return { rpc };
}
```

### Test file structure

```typescript
/// <reference types="vitest/globals" />
/**
 * functionName Tests
 *
 * Tests the repository that [does what].
 * Mocks the Supabase [client type] chain. Verifies:
 * - [Chain assertion, e.g. "Calls select->eq->single with correct args"]
 * - [Return assertion, e.g. "Returns an Entity domain instance on success"]
 * - [Error case, e.g. "Throws NotFoundError when error code is PGRST116"]
 * - Throws generic error on other Supabase errors
 * - Throws ValidationError on invalid params
 */
import { Entity } from "@shared/domain/entity/entity";
import { NotFoundError } from "@shared/errors/not_found_error";
import { ValidationError } from "@shared/errors/validation_error";
import { getEntityByIdServerEndpointRepository } from "./get_entity_by_id_server_endpoint_repository";

const validRow = {
  id: "entity-1",
  // ... all DB columns in snake_case with realistic values
  created_at: "2024-06-01T12:00:00Z",
};

// makeMockClient() factory here (see shapes above)

describe("getEntityByIdServerEndpointRepository", () => {
  it("returns an Entity domain instance on success", async () => {
    const mock = makeMockClient();
    const result = await getEntityByIdServerEndpointRepository({
      entityId: "entity-1",
      client: mock as never,
    });
    expect(result).toBeInstanceOf(Entity);
    expect(result.id).toBe("entity-1");
    expect(mock.from).toHaveBeenCalledWith("entities");
    expect(mock.select).toHaveBeenCalledWith("*");
    expect(mock.eq).toHaveBeenCalledWith("id", "entity-1");
  });

  // GET only: NotFoundError for PGRST116
  it("throws NotFoundError when Supabase returns PGRST116", async () => {
    const mock = makeMockClient({ data: null, error: { code: "PGRST116" } });
    await expect(
      getEntityByIdServerEndpointRepository({ entityId: "missing", client: mock as never })
    ).rejects.toThrow(NotFoundError);
  });

  it("throws generic error on other Supabase errors", async () => {
    const mock = makeMockClient({ data: null, error: new Error("DB error") });
    await expect(
      getEntityByIdServerEndpointRepository({ entityId: "entity-1", client: mock as never })
    ).rejects.toThrow("DB error");
  });

  it("throws ValidationError for invalid params", async () => {
    const mock = makeMockClient();
    await expect(
      getEntityByIdServerEndpointRepository({ entityId: "", client: mock as never })
    ).rejects.toThrow(ValidationError);
  });
});
```

### Pattern-specific test assertions

| Pattern | Happy path returns | Error cases |
|---------|-------------------|-------------|
| GET | `toBeInstanceOf(Entity)` + property checks | NotFoundError (PGRST116), generic error, ValidationError |
| FIND | `toEqual([...])` or `toHaveLength(N)` | generic error, empty array (no error), ValidationError |
| CREATE | `toBeInstanceOf(Entity)` + property checks | generic error, ValidationError |
| UPDATE | `toBeUndefined()` (void) | generic error, ValidationError |
| DELETE | `toBeUndefined()` (void) | generic error, ValidationError |
| RPC | `toEqual([...])` | generic error, null data returns `[]`, ValidationError |

---

## Testing providers

### Storage mock factory (best-effort)

```typescript
function makeMockAdminClient({
  files = [{ name: "avatar.jpg" }],
  listError = null,
  removeError = null,
}: {
  files?: { name: string }[];
  listError?: unknown;
  removeError?: unknown;
} = {}) {
  const remove = vi.fn().mockResolvedValue({ error: removeError });
  const list = vi.fn().mockResolvedValue({ data: files, error: listError });
  const from = vi.fn().mockReturnValue({ list, remove });
  return { storage: { from }, from, list, remove };
}
```

### Storage mock factory (upload + getPublicUrl)

```typescript
function makeMockEndpointClient({
  removeError = null,
  uploadError = null,
  publicUrl = "https://storage.example.com/bucket/path",
}: {
  removeError?: unknown;
  uploadError?: unknown;
  publicUrl?: string;
} = {}) {
  const remove = vi.fn().mockResolvedValue({ error: removeError });
  const upload = vi.fn().mockResolvedValue({ error: uploadError });
  const getPublicUrl = vi.fn().mockReturnValue({ data: { publicUrl } });
  const from = vi.fn().mockReturnValue({ remove, upload, getPublicUrl });
  return { storage: { from }, from, remove, upload, getPublicUrl };
}
```

### Best-effort provider test assertions

- **Does not throw** on list/remove errors: `await expect(...).resolves.toBeUndefined()`
- Still throws `ValidationError` on invalid params (validation runs before best-effort logic)
- Test empty file list: verify `remove` not called
- Test list error: verify `remove` not called, no throw

### Throw-on-failure provider test assertions

- Throws on remove error: verify upload not called
- Throws on upload error
- Returns expected value on success
- Throws `ValidationError` on invalid params

---

## Key rules

1. **One function per file** — file name is snake_case, function name is camelCase
2. **Params validation first** — `validateWithSchemaOrThrow` as the first line, never use return value
3. **Client suffix** — `_server_endpoint`, `_browser`, or `_admin` in file and function name
4. **Dictionary parameters** — single `{ ... }` object
5. **Mock client matches query chain** — each test builds its own mock matching the exact Supabase method chain
6. **Cast mock as `never`** — `client: mock as never` to satisfy TypeScript without full type implementation
7. **validRow constant** — define once at top of test with all DB columns in snake_case
