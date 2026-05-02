import { ValidationError } from "@shared/errors/validation_error";
import type { z } from "zod";

export type ValidateWithSchemaResult<T> = { data: T; error: null } | { data: null; error: ValidationError };

function formatMessage(issues: z.ZodIssue[], defaultMessage: string): string {
  const first = issues[0];
  if (first?.message) return first.message;
  if (issues.length > 1) {
    return issues.map((i) => i.message).join("; ");
  }
  return defaultMessage;
}

export function validateWithSchema<T>(data: unknown, schema: z.ZodType<T>, defaultMessage = "Invalid parameters"): ValidateWithSchemaResult<T> {
  const result = schema.safeParse(data);

  if (result.success) {
    return { data: result.data, error: null };
  }

  const issues = result.error.issues;
  const message = formatMessage(issues, defaultMessage);
  return { data: null, error: new ValidationError(message, issues) };
}

export function validateWithSchemaOrThrow<T>(data: unknown, schema: z.ZodType<T>, defaultMessage = "Invalid parameters"): T {
  const result = validateWithSchema(data, schema, defaultMessage);
  if (result.error) throw result.error;
  return result.data;
}
