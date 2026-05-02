import { ApiErr, ApiOk } from "@server/nextjs/api_response";
import type { z } from "zod";

/**
 * Parses the request body as JSON and validates it against a Zod schema.
 * Pure function - no Supabase or Next.js dependencies. Easily unit-testable.
 *
 * @param request - The incoming Request (e.g. NextRequest)
 * @param schema - Zod schema to validate the parsed JSON
 * @param defaultMessage - Fallback message when schema validation fails but no issue message exists
 * @returns Success with parsed data, or failure with Error
 */
export async function parseJsonBody<T>(request: Request, schema: z.ZodType<T>, defaultMessage = "Invalid request"): Promise<ApiOk<T> | ApiErr> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, error: new Error("Invalid request body") };
  }

  const parsed = schema.safeParse(body);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const firstError = parsed.error.issues[0];
  const message = firstError?.message ?? defaultMessage;
  return { ok: false, error: { message } };
}
