import { z } from "zod";

export type MergeDataBody = {
  token: string;
};

export const mergeDataBodySchema = z.object({
  token: z.string().min(1, "Merge token is required"),
}) satisfies z.ZodType<MergeDataBody>;
