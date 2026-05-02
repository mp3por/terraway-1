/// <reference types="vitest/globals" />
/**
 * MergeToken Read Model Tests
 *
 * Tests the MergeToken class (immutable domain model), shape validation,
 * and mergeTokenFromDatabase mapper. Verifies:
 * - Valid shape → frozen instance with correct properties
 * - Invalid shape → throws ValidationError
 * - Instance is frozen
 * - mergeTokenFromDatabase converts DB row (string dates → Date)
 * - mergeTokenSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { MergeToken, mergeTokenFromDatabase, mergeTokenSchema } from "./merge_token";
import type { MergeTokenShape } from "./merge_token";

const validShape: MergeTokenShape = {
  id: "mt-1",
  token: "abc123",
  anonymousUserId: "anon-1",
  createdAt: new Date("2024-01-01T00:00:00Z"),
  expiresAt: new Date("2024-01-01T00:10:00Z"),
};

const validRow = {
  id: "mt-1",
  token: "abc123",
  anonymous_user_id: "anon-1",
  created_at: "2024-01-01T00:00:00Z",
  expires_at: "2024-01-01T00:10:00Z",
};

describe("MergeToken", () => {
  it("constructs a valid instance with correct properties", () => {
    const mt = new MergeToken(validShape);
    expect(mt.id).toBe("mt-1");
    expect(mt.token).toBe("abc123");
    expect(mt.anonymousUserId).toBe("anon-1");
    expect(mt.createdAt).toEqual(new Date("2024-01-01T00:00:00Z"));
    expect(mt.expiresAt).toEqual(new Date("2024-01-01T00:10:00Z"));
  });

  it("freezes the instance", () => {
    const mt = new MergeToken(validShape);
    expect(Object.isFrozen(mt)).toBe(true);
  });

  it("throws ValidationError for missing fields", () => {
    expect(() => new MergeToken({ id: "mt-1" } as MergeTokenShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new MergeToken({ ...validShape, createdAt: "not a date" } as unknown as MergeTokenShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for empty token", () => {
    expect(() => new MergeToken({ ...validShape, token: "" })).toThrow(ValidationError);
  });
});

describe("mergeTokenSchema", () => {
  it("validates a real MergeToken instance", () => {
    const mt = new MergeToken(validShape);
    const result = mergeTokenSchema.safeParse(mt);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object with same shape", () => {
    const result = mergeTokenSchema.safeParse(validShape);
    expect(result.success).toBe(false);
  });
});

describe("mergeTokenFromDatabase", () => {
  it("converts a valid DB row to MergeToken with Date objects", () => {
    const mt = mergeTokenFromDatabase(validRow);
    expect(mt).toBeInstanceOf(MergeToken);
    expect(mt.id).toBe("mt-1");
    expect(mt.token).toBe("abc123");
    expect(mt.anonymousUserId).toBe("anon-1");
    expect(mt.createdAt).toBeInstanceOf(Date);
    expect(mt.expiresAt).toBeInstanceOf(Date);
    expect(mt.createdAt.toISOString()).toBe("2024-01-01T00:00:00.000Z");
    expect(mt.expiresAt.toISOString()).toBe("2024-01-01T00:10:00.000Z");
  });

  it("throws for invalid DB row", () => {
    expect(() => mergeTokenFromDatabase({ id: "mt-1" } as typeof validRow)).toThrow(ValidationError);
  });

  it("returns a frozen instance", () => {
    const mt = mergeTokenFromDatabase(validRow);
    expect(Object.isFrozen(mt)).toBe(true);
  });
});
