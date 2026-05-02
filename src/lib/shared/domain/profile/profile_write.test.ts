/// <reference types="vitest/globals" />
/**
 * ProfileWrite Model Tests
 *
 * Tests the ProfileWrite class (immutable write model with optional id)
 * and profileWriteToDatabase mapper. Verifies:
 * - Valid shape with id → frozen instance with all properties
 * - Valid shape without id → frozen instance (id undefined)
 * - Invalid shape → throws ValidationError
 * - profileWriteToDatabase converts camelCase → snake_case, Date → ISO string
 * - profileWriteToDatabase handles nullable lastActivityAt
 * - profileWriteSchema validates instances, rejects plain objects
 */
import { ValidationError } from "@shared/errors/validation_error";
import { ProfileWrite, profileWriteSchema, profileWriteToDatabase } from "./profile_write";
import type { ProfileWriteShape } from "./profile_write";

const now = new Date("2024-06-01T12:00:00Z");
const later = new Date("2024-06-01T13:00:00Z");

const fullWriteShape: ProfileWriteShape = {
  id: "profile-1",
  fullName: "John Doe",
  avatarUrl: "https://example.com/avatar.jpg",
  email: "john@example.com",
  needsPassword: false,
  lastActivityAt: later,
  createdAt: now,
  updatedAt: later,
};

const writeShapeWithoutId: ProfileWriteShape = {
  fullName: "Jane Doe",
  avatarUrl: null,
  email: "jane@example.com",
  needsPassword: true,
  lastActivityAt: null,
  createdAt: now,
  updatedAt: now,
};

describe("ProfileWrite", () => {
  it("constructs a valid instance with id", () => {
    const pw = new ProfileWrite(fullWriteShape);
    expect(pw.id).toBe("profile-1");
    expect(pw.fullName).toBe("John Doe");
    expect(pw.avatarUrl).toBe("https://example.com/avatar.jpg");
    expect(pw.email).toBe("john@example.com");
    expect(pw.needsPassword).toBe(false);
    expect(pw.lastActivityAt).toEqual(later);
    expect(pw.createdAt).toEqual(now);
    expect(pw.updatedAt).toEqual(later);
  });

  it("constructs a valid instance without id", () => {
    const pw = new ProfileWrite(writeShapeWithoutId);
    expect(pw.id).toBeUndefined();
    expect(pw.fullName).toBe("Jane Doe");
    expect(pw.avatarUrl).toBeNull();
    expect(pw.email).toBe("jane@example.com");
    expect(pw.needsPassword).toBe(true);
    expect(pw.lastActivityAt).toBeNull();
  });

  it("freezes the instance", () => {
    const pw = new ProfileWrite(fullWriteShape);
    expect(Object.isFrozen(pw)).toBe(true);
  });

  it("throws ValidationError for wrong types", () => {
    expect(() => new ProfileWrite({ ...fullWriteShape, createdAt: "not a date" } as unknown as ProfileWriteShape)).toThrow(ValidationError);
  });

  it("throws ValidationError for missing required fields", () => {
    expect(() => new ProfileWrite({ id: "x" } as ProfileWriteShape)).toThrow(ValidationError);
  });
});

describe("profileWriteSchema", () => {
  it("validates a real ProfileWrite instance", () => {
    const pw = new ProfileWrite(fullWriteShape);
    const result = profileWriteSchema.safeParse(pw);
    expect(result.success).toBe(true);
  });

  it("rejects a plain object", () => {
    const result = profileWriteSchema.safeParse(fullWriteShape);
    expect(result.success).toBe(false);
  });
});

describe("profileWriteToDatabase", () => {
  it("converts camelCase to snake_case and Date to ISO string", () => {
    const pw = new ProfileWrite(fullWriteShape);
    const db = profileWriteToDatabase(pw);
    expect(db.full_name).toBe("John Doe");
    expect(db.avatar_url).toBe("https://example.com/avatar.jpg");
    expect(db.email).toBe("john@example.com");
    expect(db.needs_password).toBe(false);
    expect(db.last_activity_at).toBe("2024-06-01T13:00:00.000Z");
    expect(db.created_at).toBe("2024-06-01T12:00:00.000Z");
    expect(db.updated_at).toBe("2024-06-01T13:00:00.000Z");
  });

  it("converts null lastActivityAt to null", () => {
    const pw = new ProfileWrite(writeShapeWithoutId);
    const db = profileWriteToDatabase(pw);
    expect(db.last_activity_at).toBeNull();
    expect(db.avatar_url).toBeNull();
  });

  it("does not include id in output", () => {
    const pw = new ProfileWrite(fullWriteShape);
    const db = profileWriteToDatabase(pw);
    expect(db).not.toHaveProperty("id");
  });
});
