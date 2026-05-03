---
name: domain-modeling
description: Load this skill when creating or modifying domain models — immutable classes, read/write/API models, row schemas, shape schemas, mappers, and the updateFrozen pattern.
---

# Domain Modeling Patterns for Foodobox

Full reference: `docs/engineering/CODING_STANDARDS_BACK_END.md` § Domain Model Definition, Domain Write Model Conventions, API Models for HTTP Responses.

## Read model structure (`shared/domain/<entity>/<entity>.ts`)

Each domain read model file contains these exports in order:

### 1. Row schema
Validates the raw database row. Must satisfy `z.ZodType<Tables<"table_name">>` so DB schema changes cause TypeScript errors.

```typescript
export const entityRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
}) satisfies z.ZodType<Tables<"entities">>;
```

Row schemas may use `z.T().optional()` for fields the DB can omit. The mapper normalizes to `null` or `[]`.

### 2. Shape interface
Domain shape in camelCase. Uses `T | null` (never `field?: T`). Arrays are `readonly T[]`.

```typescript
export interface EntityShape {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  tags: readonly string[];
  createdAt: Date;
  updatedAt: Date;
}
```

### 3. Shape schema
Validates constructor input. Satisfies `z.ZodType<EntityShape>`.

```typescript
export const entityShapeSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  tags: z.array(z.string()).readonly(),
  createdAt: z.date(),
  updatedAt: z.date(),
}) satisfies z.ZodType<EntityShape>;
```

### 4. Immutable class
`readonly` properties, no methods. Constructor validates then freezes.

```typescript
export class Entity implements EntityShape {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly description: string | null;
  readonly tags: readonly string[];
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(data: EntityShape) {
    validateWithSchemaOrThrow(data, entityShapeSchema, "Invalid Entity");
    this.id = data.id;
    this.userId = data.userId;
    this.name = data.name;
    this.description = data.description;
    this.tags = data.tags;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    Object.freeze(this);
  }
}
```

**Never use the return value of `validateWithSchemaOrThrow`** — use the original `data` parameter.

### 5. Instance schema
For fast validation at function boundaries:

```typescript
export const entityInstanceSchema = z.instanceof(Entity);
```

### 6. Mapper (from database)
Standalone function (not a class method). Validates row, transforms, returns new instance.

```typescript
export function entityFromDatabase(row: Tables<"entities">): Entity {
  validateWithSchemaOrThrow(row, entityRowSchema, "Invalid entity row");
  return new Entity({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description ?? null,
    tags: row.tags ?? [],
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}
```

## Write model (`shared/domain/<entity>/<entity>_write.ts`)

- Derives from the read model's shape schema via Zod composition (`.partial()`, `.omit()`, `.extend()`)
- Immutable class like the read model
- One write model with optional `id` for create (absent) and update (present)
- Mapper: `entityWriteToDatabase(write)` maps to `TablesUpdate`/`TablesInsert`

## API model (`shared/domain/<entity>/<entity>_api.ts`)

For HTTP responses. Dates become strings.

```typescript
// Type — uses TO_JSON to convert Date → string
export type EntityApi = TO_JSON<EntityShape>;

// Schema — z.string() for date fields
export const entityApiSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  tags: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<EntityApi>;

// Domain → API (endpoint uses this before jsonOk)
export function entityToApi(entity: Entity): EntityApi {
  return {
    id: entity.id,
    userId: entity.userId,
    name: entity.name,
    description: entity.description,
    tags: [...entity.tags],
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

// API → Domain (client uses this after fetching)
export function entityFromApi(data: unknown): Entity {
  validateWithSchemaOrThrow(data, entityApiSchema, "Invalid entity API data");
  const api = data as EntityApi;
  return new Entity({
    id: api.id,
    userId: api.userId,
    name: api.name,
    description: api.description,
    tags: api.tags,
    createdAt: new Date(api.createdAt),
    updatedAt: new Date(api.updatedAt),
  });
}
```

## Updating frozen instances

Never mutate domain objects. Use `updateFrozen` from `@shared/immutable/immutable.ts`:

```typescript
const updated = updateFrozen(existingEntity, { name: "new name" });
```

## Key rules summary

1. **`readonly` + `Object.freeze`** on all domain classes
2. **`T | null`** not `field?: T` (except `AuthUserWrite`)
3. **Arrays**: `readonly T[]`, default to `[]` in mappers
4. **Dates**: `Date` in domain, ISO strings at DB and HTTP boundaries
5. **Mappers are standalone functions**, not class methods
6. **`validateWithSchemaOrThrow`** in constructors and mappers — never use return value
7. **Row schema `satisfies z.ZodType<Tables<"table">>`** to catch DB schema drift

---

## Testing domain models

Domain model tests are **pure unit tests** — no mocking anywhere. Each model file (`<entity>.ts`, `<entity>_write.ts`, `<entity>_api.ts`) has a co-located test file.

### Fixture strategy

Every test file defines two fixtures:

- **Full fixture** — all fields populated (including nullable fields with real values)
- **Minimal fixture** — all nullable/optional fields set to `null` (or omitted for optional `id` in write models)

```typescript
const now = new Date("2024-06-01T12:00:00Z");
const later = new Date("2024-06-01T13:00:00Z");

const fullShape: EntityShape = {
  id: "entity-1",
  name: "Test Entity",
  description: "A test entity",
  tags: ["tag1", "tag2"],
  createdAt: now,
  updatedAt: later,
};

const minimalShape: EntityShape = {
  id: "entity-2",
  name: "Minimal",
  description: null,
  tags: [],
  createdAt: now,
  updatedAt: now,
};
```

For read model tests, also define row fixtures (snake_case, dates as strings):

```typescript
const fullRow = {
  id: "entity-1",
  name: "Test Entity",
  description: "A test entity",
  tags: ["tag1", "tag2"],
  created_at: "2024-06-01T12:00:00Z",
  updated_at: "2024-06-01T13:00:00Z",
};

const minimalRow = {
  id: "entity-2",
  name: "Minimal",
  description: null,
  tags: null,
  created_at: "2024-06-01T12:00:00Z",
  updated_at: "2024-06-01T12:00:00Z",
};
```

### Read model test template (`<entity>.test.ts`)

```typescript
/// <reference types="vitest/globals" />
/**
 * Entity Read Model Tests
 *
 * Tests the Entity class (immutable domain model), shape validation,
 * and entityFromDatabase mapper. Verifies:
 * - Valid shape → frozen instance with correct properties
 * - Nullable fields handled correctly (null and non-null)
 * - Invalid shape → throws ValidationError
 * - Instance is frozen
 * - entityFromDatabase converts DB row (snake_case, string dates → camelCase, Date)
 * - entityInstanceSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { Entity, entityFromDatabase, entityInstanceSchema } from "./entity";
import type { EntityShape } from "./entity";

// ... fullShape, minimalShape, fullRow, minimalRow fixtures ...

describe("Entity", () => {
  it("constructs a valid instance with all fields populated", () => {
    const e = new Entity(fullShape);
    expect(e.id).toBe("entity-1");
    expect(e.name).toBe("Test Entity");
    expect(e.description).toBe("A test entity");
    expect(e.tags).toEqual(["tag1", "tag2"]);
    expect(e.createdAt).toEqual(now);
    expect(e.updatedAt).toEqual(later);
  });

  it("constructs a valid instance with all nullable fields null", () => {
    const e = new Entity(minimalShape);
    expect(e.description).toBeNull();
    expect(e.tags).toEqual([]);
  });

  it("freezes the instance", () => {
    const e = new Entity(fullShape);
    expect(Object.isFrozen(e)).toBe(true);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new Entity({ id: "x" } as EntityShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new Entity({ ...fullShape, createdAt: "not a date" } as unknown as EntityShape)).toThrow(ValidationError);
  });
});

describe("entityInstanceSchema", () => {
  it("validates a real Entity instance", () => {
    const e = new Entity(fullShape);
    const result = entityInstanceSchema.safeParse(e);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object with the same shape", () => {
    const result = entityInstanceSchema.safeParse(fullShape);
    expect(result.success).toBe(false);
  });
});

describe("entityFromDatabase", () => {
  it("converts a full DB row to Entity with Date objects", () => {
    const e = entityFromDatabase(fullRow);
    expect(e).toBeInstanceOf(Entity);
    expect(e.id).toBe("entity-1");
    expect(e.createdAt).toBeInstanceOf(Date);
    expect(e.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
  });

  it("converts a minimal DB row, setting nullable fields to null", () => {
    const e = entityFromDatabase(minimalRow);
    expect(e).toBeInstanceOf(Entity);
    expect(e.description).toBeNull();
    expect(e.tags).toEqual([]);
  });

  it("throws ValidationError for invalid row", () => {
    expect(() => entityFromDatabase({ id: 123 } as never)).toThrow(ValidationError);
  });

  it("returns a frozen instance", () => {
    const e = entityFromDatabase(fullRow);
    expect(Object.isFrozen(e)).toBe(true);
  });
});
```

### Write model test template (`<entity>_write.test.ts`)

```typescript
/// <reference types="vitest/globals" />
/**
 * EntityWrite Model Tests
 *
 * Tests the EntityWrite class (immutable write model with optional id)
 * and entityWriteToDatabase mapper. Verifies:
 * - Valid shape with id → frozen instance with all properties
 * - Valid shape without id → frozen instance (id undefined)
 * - Invalid shape → throws ValidationError
 * - entityWriteToDatabase converts camelCase → snake_case, Date → ISO string
 * - entityWriteToDatabase handles nullable fields
 * - entityWriteSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { EntityWrite, entityWriteSchema, entityWriteToDatabase } from "./entity_write";
import type { EntityWriteShape } from "./entity_write";

// ... fullWriteShape (with id), writeShapeWithoutId fixtures ...

describe("EntityWrite", () => {
  it("constructs a valid instance with id", () => {
    const ew = new EntityWrite(fullWriteShape);
    expect(ew.id).toBe("entity-1");
    // ... assert all fields
  });

  it("constructs a valid instance without id", () => {
    const ew = new EntityWrite(writeShapeWithoutId);
    expect(ew.id).toBeUndefined();
    // ... assert required fields
  });

  it("freezes the instance", () => {
    expect(Object.isFrozen(new EntityWrite(fullWriteShape))).toBe(true);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new EntityWrite({ ...fullWriteShape, createdAt: "not a date" } as unknown as EntityWriteShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new EntityWrite({ id: "x" } as EntityWriteShape)).toThrow(ValidationError);
  });
});

describe("entityWriteSchema", () => {
  it("validates a real EntityWrite instance", () => {
    expect(entityWriteSchema.safeParse(new EntityWrite(fullWriteShape)).success).toBe(true);
  });

  it("rejects a plain object", () => {
    expect(entityWriteSchema.safeParse(fullWriteShape).success).toBe(false);
  });
});

describe("entityWriteToDatabase", () => {
  it("converts camelCase to snake_case and Date to ISO string", () => {
    const db = entityWriteToDatabase(new EntityWrite(fullWriteShape));
    expect(db.created_at).toBe("2024-06-01T12:00:00.000Z");
    // ... assert all snake_case fields
  });

  it("handles null values", () => {
    const db = entityWriteToDatabase(new EntityWrite(writeShapeWithoutId));
    expect(db.description).toBeNull();
  });

  it("does not include id in output", () => {
    const db = entityWriteToDatabase(new EntityWrite(fullWriteShape));
    expect(db).not.toHaveProperty("id");
  });
});
```

### API model test template (`<entity>_api.test.ts`)

```typescript
/// <reference types="vitest/globals" />
/**
 * Entity API Model Tests
 *
 * Tests entityToApi and entityFromApi roundtrip. Verifies:
 * - entityToApi converts Date → ISO string, preserves primitives
 * - entityToApi handles nullable date fields (null stays null)
 * - entityFromApi validates unknown input and returns Entity with Dates
 * - entityFromApi rejects invalid data
 * - Roundtrip: domain → API → domain preserves values
 */
import { ValidationError } from "@shared/errors/validation_error";
import { Entity } from "./entity";
import { entityToApi, entityFromApi } from "./entity_api";
import type { EntityShape } from "./entity";
import type { EntityApi } from "./entity_api";

// ... fullShape, minimalShape fixtures (same as read model tests) ...

describe("entityToApi", () => {
  it("converts all Date fields to ISO strings", () => {
    const entity = new Entity(fullShape);
    const api = entityToApi(entity);
    expect(api.createdAt).toBe("2024-06-01T12:00:00.000Z");
    expect(api.updatedAt).toBe("2024-06-01T13:00:00.000Z");
    // ... assert all primitive fields preserved
  });

  it("converts nullable Date fields to null when null", () => {
    const entity = new Entity(minimalShape);
    const api = entityToApi(entity);
    expect(api.description).toBeNull();
    // ... assert nullable dates are null
  });
});

describe("entityFromApi", () => {
  it("validates and converts API data to Entity with Date objects", () => {
    const apiData: EntityApi = {
      id: "entity-1",
      name: "Test Entity",
      description: "A test entity",
      tags: ["tag1", "tag2"],
      createdAt: "2024-06-01T12:00:00.000Z",
      updatedAt: "2024-06-01T13:00:00.000Z",
    };
    const entity = entityFromApi(apiData);
    expect(entity).toBeInstanceOf(Entity);
    expect(entity.createdAt).toBeInstanceOf(Date);
    expect(entity.createdAt.toISOString()).toBe("2024-06-01T12:00:00.000Z");
  });

  it("handles null date fields in API data", () => {
    const apiData: EntityApi = { /* ... nullable dates null ... */ };
    const entity = entityFromApi(apiData);
    expect(entity.description).toBeNull();
  });

  it("throws ValidationError for invalid data", () => {
    expect(() => entityFromApi({ id: 123 })).toThrow(ValidationError);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => entityFromApi({})).toThrow(ValidationError);
  });
});

describe("entity API roundtrip", () => {
  it("domain → API → domain preserves all values", () => {
    const original = new Entity(fullShape);
    const api = entityToApi(original);
    const restored = entityFromApi(api);

    expect(restored).toBeInstanceOf(Entity);
    expect(restored.id).toBe(original.id);
    expect(restored.createdAt.toISOString()).toBe(original.createdAt.toISOString());
    // ... assert all fields match
  });

  it("roundtrip preserves null values", () => {
    const original = new Entity(minimalShape);
    const api = entityToApi(original);
    const restored = entityFromApi(api);

    expect(restored.description).toBeNull();
    // ... assert all nullable fields remain null
  });
});
```

### Key testing rules

1. **No mocking** — all domain model tests are pure unit tests
2. **Two fixture levels** — full (all fields populated) and minimal (nullables as null)
3. **Immutability assertion** — `expect(Object.isFrozen(instance)).toBe(true)` in every describe block
4. **Instance schema rejection** — `z.instanceof(Entity)` accepts real instances, rejects plain objects
5. **Mapper validation** — test that invalid rows throw `ValidationError`
6. **API roundtrip** — `domain → API → domain` must preserve all values including null
7. **Write model id** — test both with-id and without-id construction
