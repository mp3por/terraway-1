import { z } from "zod";

export type RegisterFormData = {
  email: string;
  fullName: string;
};

export const registerFormDataSchema = z.object({
  email: z.email(),
  fullName: z.string().min(1),
}) satisfies z.ZodType<RegisterFormData>;
