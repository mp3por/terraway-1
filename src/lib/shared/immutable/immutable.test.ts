/// <reference types="vitest/globals" />
/**
 * deepFreeze and updateFrozen Tests
 *
 * Tests the immutability utilities used by all domain models.
 * No mocks — these are pure functions operating on plain objects, arrays, and class instances.
 */
import { deepFreeze, updateFrozen } from "./immutable";
import type { Immutable, DeepPartial } from "./immutable";

describe("deepFreeze", () => {
  it("freezes a plain object", () => {
    const obj = { a: 1, b: "hello" };
    const frozen = deepFreeze(obj);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it("freezes nested objects recursively", () => {
    const obj = { outer: { inner: { deep: "value" } } };
    const frozen = deepFreeze(obj);
    expect(Object.isFrozen(frozen)).toBe(true);
    expect(Object.isFrozen(frozen.outer)).toBe(true);
    expect(Object.isFrozen(frozen.outer.inner)).toBe(true);
  });

  it("freezes arrays and their items", () => {
    const arr = [{ name: "a" }, { name: "b" }];
    const frozen = deepFreeze(arr);
    expect(Object.isFrozen(frozen)).toBe(true);
    expect(Object.isFrozen(frozen[0])).toBe(true);
    expect(Object.isFrozen(frozen[1])).toBe(true);
  });

  it("returns already-frozen objects as-is", () => {
    const obj = Object.freeze({ a: 1 });
    const result = deepFreeze(obj);
    expect(result).toBe(obj);
  });

  it("freezes Date without recursing into it", () => {
    const date = new Date("2024-01-01");
    const frozen = deepFreeze(date);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it("freezes Map without recursing into it", () => {
    const map = new Map([["key", "value"]]);
    const frozen = deepFreeze(map);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it("freezes Set without recursing into it", () => {
    const set = new Set([1, 2, 3]);
    const frozen = deepFreeze(set);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it("returns null as-is", () => {
    expect(deepFreeze(null)).toBeNull();
  });

  it("returns primitives as-is", () => {
    expect(deepFreeze(42)).toBe(42);
    expect(deepFreeze("hello")).toBe("hello");
    expect(deepFreeze(true)).toBe(true);
    expect(deepFreeze(undefined)).toBeUndefined();
  });

  it("freezes class instances and their properties", () => {
    class Foo {
      readonly name: string;
      constructor(name: string) {
        this.name = name;
      }
    }
    const instance = new Foo("test");
    const frozen = deepFreeze(instance);
    expect(Object.isFrozen(frozen)).toBe(true);
  });
});

describe("updateFrozen", () => {
  interface TestShape {
    name: string;
    age: number;
  }

  it("patches a field and returns a new object", () => {
    const base = deepFreeze({ name: "Alice", age: 30 }) as Immutable<TestShape>;
    const result = updateFrozen(base, { age: 31 } as DeepPartial<TestShape>);
    expect(result.name).toBe("Alice");
    expect(result.age).toBe(31);
  });

  it("does not mutate the original", () => {
    const base = deepFreeze({ name: "Alice", age: 30 }) as Immutable<TestShape>;
    updateFrozen(base, { age: 31 } as DeepPartial<TestShape>);
    expect(base.age).toBe(30);
  });

  it("deep merges nested plain objects", () => {
    interface Nested {
      outer: { a: number; b: number };
    }
    const base = deepFreeze({ outer: { a: 1, b: 2 } }) as Immutable<Nested>;
    const result = updateFrozen(base, { outer: { a: 10 } } as DeepPartial<Nested>);
    expect(result.outer!.a).toBe(10);
    expect(result.outer!.b).toBe(2);
  });

  it("replaces arrays entirely", () => {
    interface WithArray {
      items: number[];
    }
    const base = deepFreeze({ items: [1, 2, 3] }) as Immutable<WithArray>;
    const result = updateFrozen(base, { items: [4, 5] } as DeepPartial<WithArray>);
    expect([...(result.items as readonly number[])]).toEqual([4, 5]);
  });

  it("replaces Date entirely", () => {
    interface WithDate {
      createdAt: Date;
    }
    const oldDate = new Date("2024-01-01");
    const newDate = new Date("2025-06-15");
    const base = deepFreeze({ createdAt: oldDate }) as Immutable<WithDate>;
    const result = updateFrozen(base, { createdAt: newDate } as DeepPartial<WithDate>);
    expect(result.createdAt).toBe(newDate);
  });

  it("reuses original value when patch is undefined", () => {
    const base = deepFreeze({ name: "Alice", age: 30 }) as Immutable<TestShape>;
    const result = updateFrozen(base, {} as DeepPartial<TestShape>);
    expect(result.name).toBe("Alice");
    expect(result.age).toBe(30);
  });

  it("returns a deep-frozen result", () => {
    interface Nested {
      outer: { inner: string };
    }
    const base = deepFreeze({ outer: { inner: "old" } }) as Immutable<Nested>;
    const result = updateFrozen(base, { outer: { inner: "new" } } as DeepPartial<Nested>);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.outer)).toBe(true);
  });

  it("preserves prototype for class instances", () => {
    class Person {
      readonly name: string;
      readonly age: number;
      constructor(name: string, age: number) {
        this.name = name;
        this.age = age;
        Object.freeze(this);
      }
    }

    const base = deepFreeze(new Person("Alice", 30)) as Immutable<Person>;
    const result = updateFrozen(base, { age: 31 } as DeepPartial<Person>);
    expect(result).toBeInstanceOf(Person);
    expect(result.name).toBe("Alice");
    expect(result.age).toBe(31);
    expect(Object.isFrozen(result)).toBe(true);
  });
});
