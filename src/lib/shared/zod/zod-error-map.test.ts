/// <reference types="vitest/globals" />
/**
 * zod-error-map Tests
 *
 * Tests the global Zod error map that maps Zod issue codes to translation keys.
 * The error map is activated as a side-effect import.
 * Verifies:
 * - too_small (string, min=1) → "validation.required"
 * - too_small (string, min>1) → "validation.minLength"
 * - too_big → "validation.tooBig"
 * - invalid_format (email) → "validation.emailInvalid"
 * - invalid_type → "validation.invalidType"
 * - Default fallback → "validation.invalid"
 */
import { z } from "zod";

// Import the side-effect module to activate the global error map
import "@shared/zod/zod-error-map";

function getFirstIssueMessage(schema: z.ZodType, data: unknown): string {
  const result = schema.safeParse(data);
  if (result.success) throw new Error("Expected validation to fail");
  return result.error.issues[0]!.message;
}

describe("zod-error-map", () => {
  it("maps too_small (string, min=1) to validation.required", () => {
    const schema = z.object({ name: z.string().min(1) });
    const message = getFirstIssueMessage(schema, { name: "" });
    expect(message).toBe("validation.required");
  });

  it("maps too_small (string, min>1) to validation.minLength", () => {
    const schema = z.object({ password: z.string().min(8) });
    const message = getFirstIssueMessage(schema, { password: "abc" });
    expect(message).toBe("validation.minLength");
  });

  it("maps too_big to validation.tooBig", () => {
    const schema = z.object({ name: z.string().max(5) });
    const message = getFirstIssueMessage(schema, { name: "toolongstring" });
    expect(message).toBe("validation.tooBig");
  });

  it("maps invalid_format (email) to validation.emailInvalid", () => {
    const schema = z.object({ email: z.email() });
    const message = getFirstIssueMessage(schema, { email: "not-an-email" });
    expect(message).toBe("validation.emailInvalid");
  });

  it("maps invalid_type to validation.invalidType", () => {
    const schema = z.object({ count: z.number() });
    const message = getFirstIssueMessage(schema, { count: "not-a-number" });
    expect(message).toBe("validation.invalidType");
  });

  it("maps too_small (number) to validation.tooSmall", () => {
    const schema = z.object({ count: z.number().min(5) });
    const message = getFirstIssueMessage(schema, { count: 2 });
    expect(message).toBe("validation.tooSmall");
  });

  it("maps unrecognized_keys to validation.invalid", () => {
    const schema = z.object({ name: z.string() }).strict();
    const message = getFirstIssueMessage(schema, { name: "test", extra: "field" });
    expect(message).toBe("validation.invalid");
  });

  it("per-schema error overrides take priority", () => {
    const schema = z.object({
      avatar: z.string().refine(() => false, "validation.avatarNotImage"),
    });
    const message = getFirstIssueMessage(schema, { avatar: "test" });
    expect(message).toBe("validation.avatarNotImage");
  });
});
