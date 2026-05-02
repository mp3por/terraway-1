import { z } from "zod";

export type PasswordFormData = {
  password: string;
};

export const passwordFormDataSchema = z.object({
  password: z.string().min(8),
}) satisfies z.ZodType<PasswordFormData>;
