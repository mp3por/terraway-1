/// <reference types="vitest/globals" />
/**
 * MergeTokenWrite Model Tests
 *
 * Tests the MergeTokenWrite class (immutable write model) and
 * mergeTokenWriteToDatabaseCreate mapper. Verifies:
 * - Construction with and without id
 * - Invalid shape → throws ValidationError
 * - Instance is frozen
 * - Mapper produces correct snake_case DB insert with ISO date strings
 * - Mapper rejects non-MergeTokenWrite input
 */
import { ValidationError } from "@shared/errors/validation_error";
import { MergeTokenWrite, mergeTokenWriteSchema, mergeTokenWriteToDatabaseCreate } from "./merge_token_write";
import type { MergeTokenWriteShape } from "./merge_token_write";

const now = new Date("2024-01-01T00:00:00Z");
const later = new Date("2024-01-01T00:10:00Z");

const validShapeWithId: MergeTokenWriteShape = {
  id: "mt-1",
  token: "abc123",
  anonymousUserId: "anon-1",
  createdAt: now,
  expiresAt: later,
};

const validShapeWithoutId: MergeTokenWriteShape = {
  token: "abc123",
  anonymousUserId: "anon-1",
  createdAt: now,
  expiresAt: later,
};

describe("MergeTokenWrite", () => {
  it("constructs with id", () => {
    const mw = new MergeTokenWrite(validShapeWithId);
    expect(mw.id).toBe("mt-1");
    expect(mw.token).toBe("abc123");
    expect(mw.anonymousUserId).toBe("anon-1");
    expect(mw.createdAt).toBe(now);
    expect(mw.expiresAt).toBe(later);
  });

  it("constructs without id", () => {
    const mw = new MergeTokenWrite(validShapeWithoutId);
    expect(mw.id).toBeUndefined();
    expect(mw.token).toBe("abc123");
  });

  it("freezes the instance", () => {
    const mw = new MergeTokenWrite(validShapeWithId);
    expect(Object.isFrozen(mw)).toBe(true);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new MergeTokenWrite({ token: "abc" } as MergeTokenWriteShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new MergeTokenWrite({ ...validShapeWithId, createdAt: "not a date" } as unknown as MergeTokenWriteShape)).toThrow(ValidationError);
  });
});

describe("mergeTokenWriteSchema", () => {
  it("validates a real MergeTokenWrite instance", () => {
    const mw = new MergeTokenWrite(validShapeWithId);
    const result = mergeTokenWriteSchema.safeParse(mw);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object", () => {
    const result = mergeTokenWriteSchema.safeParse(validShapeWithId);
    expect(result.success).toBe(false);
  });
});

describe("mergeTokenWriteToDatabaseCreate", () => {
  it("converts MergeTokenWrite to snake_case DB insert with ISO strings", () => {
    const mw = new MergeTokenWrite(validShapeWithId);
    const row = mergeTokenWriteToDatabaseCreate(mw);
    expect(row).toEqual({
      token: "abc123",
      anonymous_user_id: "anon-1",
      created_at: "2024-01-01T00:00:00.000Z",
      expires_at: "2024-01-01T00:10:00.000Z",
    });
  });

  it("omits id from the DB insert", () => {
    const mw = new MergeTokenWrite(validShapeWithId);
    const row = mergeTokenWriteToDatabaseCreate(mw);
    expect(row).not.toHaveProperty("id");
  });

  it("throws for non-MergeTokenWrite input", () => {
    expect(() => mergeTokenWriteToDatabaseCreate(validShapeWithId as unknown as MergeTokenWrite)).toThrow(ValidationError);
  });
});
