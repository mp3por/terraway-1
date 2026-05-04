import z from "zod";

export interface LoginFormData {
  email: string;
  password: string;
}

export const loginFormDataSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
}) satisfies z.ZodType<LoginFormData>;
