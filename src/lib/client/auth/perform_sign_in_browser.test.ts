/// <reference types="vitest/globals" />
/**
 * performSignIn unit tests
 *
 * Covers: params are validated first, supabase.auth.signInWithPassword is called
 * with the correct email and password, success returns { success: true },
 * a Supabase auth error returns { success: false, error }, and invalid params
 * throw ValidationError before any Supabase call.
 */

import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@shared/zod/validate_with_schema", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@shared/zod/validate_with_schema")>();
  return {
    validateWithSchemaOrThrow: vi.fn().mockImplementation(mod.validateWithSchemaOrThrow),
  };
});

import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import { ValidationError } from "@shared/errors/validation_error";
import { performSignIn } from "./perform_sign_in_browser";
import type { LoginFormData } from "@shared/validations/login_form_data_schema";

const validData: LoginFormData = { email: "trader@example.com", password: "secret123" };

function makeSupabase(result: { error: { message: string } | null }) {
  return {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue(result),
    },
  } as any;
}

describe("performSignIn", () => {
  beforeEach(() => {
    vi.mocked(validateWithSchemaOrThrow).mockClear();
  });

  it("returns { success: true } when Supabase auth succeeds", async () => {
    const supabase = makeSupabase({ error: null });
    const result = await performSignIn({ data: validData, supabase });
    expect(result).toEqual({ success: true });
  });

  it("calls signInWithPassword with email and password from data", async () => {
    const supabase = makeSupabase({ error: null });
    await performSignIn({ data: validData, supabase });
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "trader@example.com",
      password: "secret123",
    });
  });

  it("returns { success: false, error } when Supabase returns an auth error", async () => {
    const supabase = makeSupabase({ error: { message: "Invalid login credentials" } });
    const result = await performSignIn({ data: validData, supabase });
    expect(result).toEqual({ success: false, error: "Invalid login credentials" });
  });

  it("calls validateWithSchemaOrThrow with params, schema, and default message", async () => {
    const supabase = makeSupabase({ error: null });
    const params = { data: validData, supabase };
    await performSignIn(params);
    expect(validateWithSchemaOrThrow).toHaveBeenCalledWith(params, expect.any(Object), "Invalid parameters");
  });

  it("throws ValidationError for invalid data without calling Supabase", async () => {
    const supabase = makeSupabase({ error: null });
    await expect(performSignIn({ data: { email: "", password: "" }, supabase })).rejects.toThrow(ValidationError);
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("throws ValidationError when supabase param is null", async () => {
    await expect(performSignIn({ data: validData, supabase: null as any })).rejects.toThrow(ValidationError);
  });
});
