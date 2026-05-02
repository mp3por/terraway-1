/**
 * Register handler — calls the register API; returns success or a user-facing error string.
 */

import z from "zod";
import { apiClient, getApiErrorMessage } from "@client/api/client";
import { type RegisterFormData, registerFormDataSchema } from "@shared/validations/register_form_data_schema";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

export type PerformRegisterResult = { success: true } | { success: false; error: string };

interface PerformRegisterParams {
  data: RegisterFormData;
}

const performRegisterParamsSchema = z.object({
  data: registerFormDataSchema,
}) satisfies z.ZodType<PerformRegisterParams>;

export async function performRegister(parameters: PerformRegisterParams): Promise<PerformRegisterResult> {
  validateWithSchemaOrThrow(parameters, performRegisterParamsSchema, "Invalid parameters");
  const { data } = parameters;

  try {
    await apiClient.post("/api/auth/register", { email: data.email, fullName: data.fullName });
    return { success: true };
  } catch (err) {
    return { success: false, error: getApiErrorMessage(err) };
  }
}
