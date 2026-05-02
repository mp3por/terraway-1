import z from "zod";
import { validateWithSchemaOrThrow } from "../zod/validate_with_schema";

export type DisplayDateParameters = {
  date: string | Date;
  locale: string;
};

const displayDateParametersSchema = z.object({
  date: z.union([z.string(), z.date()]),
  locale: z.string(),
}) satisfies z.ZodType<DisplayDateParameters>;

export function displayDate(parameters: DisplayDateParameters): string {
  validateWithSchemaOrThrow(parameters, displayDateParametersSchema, "Invalid parameters");
  const { date, locale } = parameters;
  return new Date(date).toLocaleDateString(locale, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}
