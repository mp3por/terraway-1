import { z } from "zod";

export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"] as const;

export type AvatarBody = {
  avatar: File;
};

export const avatarBodySchema = z
  .object({
    avatar: z
      .instanceof(File, { message: "validation.avatarNoFile" })
      .refine((f) => f.type.startsWith("image/"), "validation.avatarNotImage")
      .refine((f) => f.size <= MAX_FILE_SIZE, "validation.avatarTooLarge")
      .refine((f) => {
        const ext = f.name.split(".").pop()?.toLowerCase();
        return ext !== undefined && ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number]);
      }, "validation.avatarInvalidType"),
  })
  .strict() satisfies z.ZodType<AvatarBody>;
