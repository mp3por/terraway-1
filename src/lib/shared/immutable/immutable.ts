type Primitive = null | undefined | string | number | boolean | symbol | bigint;

export type Immutable<T> = T extends Primitive
  ? T
  : T extends (...args: unknown[]) => unknown
    ? T
    : T extends ReadonlyArray<infer U>
      ? ReadonlyArray<Immutable<U>>
      : T extends ReadonlyMap<infer K, infer V>
        ? ReadonlyMap<Immutable<K>, Immutable<V>>
        : T extends ReadonlySet<infer U>
          ? ReadonlySet<Immutable<U>>
          : { readonly [K in keyof T]: Immutable<T[K]> };

export type DeepPartial<T> = T extends Primitive
  ? T
  : T extends (...args: unknown[]) => unknown
    ? T
    : T extends ReadonlyArray<infer U>
      ? ReadonlyArray<DeepPartial<U>>
      : T extends ReadonlyMap<infer K, infer V>
        ? ReadonlyMap<DeepPartial<K>, DeepPartial<V>>
        : T extends ReadonlySet<infer U>
          ? ReadonlySet<DeepPartial<U>>
          : { [K in keyof T]?: DeepPartial<T[K]> };

/**
 * Deep-freezes plain objects + arrays. Treats Date/Map/Set/typed arrays as opaque.
 * If you need deep-freezing for Map/Set contents, do it explicitly.
 */
export function deepFreeze<T>(obj: T): Immutable<T> {
  if (obj === null || typeof obj !== "object") return obj as Immutable<T>;
  if (Object.isFrozen(obj)) return obj as Immutable<T>;

  // Arrays
  if (Array.isArray(obj)) {
    for (const item of obj) deepFreeze(item);
    return Object.freeze(obj) as Immutable<T>;
  }

  // Opaque / special objects (extend as needed)
  if (obj instanceof Date || obj instanceof Map || obj instanceof Set || ArrayBuffer.isView(obj)) {
    return Object.freeze(obj) as Immutable<T>;
  }

  // Plain objects / class instances: freeze own props
  for (const key of Reflect.ownKeys(obj)) {
    const desc = Object.getOwnPropertyDescriptor(obj, key);
    if (!desc || !("value" in desc)) continue;
    deepFreeze((obj as Record<string | symbol, unknown>)[key]);
  }

  return Object.freeze(obj) as Immutable<T>;
}

/** Minimal "is plain object" check used by updater. */
function isPlainObject(x: unknown): x is Record<string, unknown> {
  if (x === null || typeof x !== "object") return false;
  const proto = Object.getPrototypeOf(x);
  return proto === Object.prototype || proto === null;
}

/**
 * Creates a new instance by cloning `base` and applying `patch`.
 * - Preserves prototype of `base` (works with class instances).
 * - Applies patch deeply for plain objects.
 * - Arrays are replaced (not merged).
 * - Dates/Maps/Sets are replaced (not merged).
 * - Returns a deep-frozen result.
 */
export function updateFrozen<T extends object>(base: Immutable<T>, patch: DeepPartial<T>): Immutable<T> {
  const clone = (value: unknown, p: unknown): unknown => {
    // If no patch for this node, just reuse the value (already frozen).
    if (p === undefined) return value;

    // Primitives / functions: patch replaces.
    if (value === null || typeof value !== "object") return p;

    // Arrays: replace whole array by default (agent-safe, predictable).
    if (Array.isArray(value)) return p;

    // Opaque types: replace.
    if (value instanceof Date || value instanceof Map || value instanceof Set || ArrayBuffer.isView(value)) {
      return p;
    }

    // Plain object merge (deep)
    if (isPlainObject(value) && isPlainObject(p)) {
      const out: Record<string, unknown> = { ...value };
      for (const k of Object.keys(p)) {
        out[k] = clone((value as Record<string, unknown>)[k], (p as Record<string, unknown>)[k]);
      }
      return out;
    }

    // Class instance merge:
    // Create a new object with same prototype, copy enumerable props, then apply patch (shallow + deep for plain props).
    const out = Object.create(Object.getPrototypeOf(value));
    Object.assign(out, value);

    if (p && typeof p === "object") {
      for (const k of Object.keys(p as Record<string, unknown>)) {
        (out as Record<string, unknown>)[k] = clone((value as Record<string, unknown>)[k], (p as Record<string, unknown>)[k]);
      }
    }
    return out;
  };

  const updated = clone(base, patch) as T;
  return deepFreeze(updated);
}
