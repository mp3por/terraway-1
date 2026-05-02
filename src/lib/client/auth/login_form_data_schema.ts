import { z } from "zod";

export type LoginFormData = {
  email: string;
  password: string;
};

export const loginFormDataSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
}) satisfies z.ZodType<LoginFormData>;
