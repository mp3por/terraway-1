import { z } from "zod";

export type ProfileFormData = {
  fullName: string;
};

export const profileFormDataSchema = z.object({
  fullName: z.string().min(1),
}) satisfies z.ZodType<ProfileFormData>;
