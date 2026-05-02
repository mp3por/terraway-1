/**
 * Global Zod error map that outputs translation keys instead of English strings.
 *
 * These keys (e.g. "validation.required") are resolved by FormMessage via
 * next-intl's useTranslations(). If a schema provides its own error message
 * (per-schema override), it takes priority over this global map.
 *
 * Import this module as a side-effect to activate the error map:
 *   import "@shared/zod/zod-error-map";
 */
import { z } from "zod";

z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        return "validation.invalidType";

      case "invalid_format":
        if ("format" in issue && issue.format === "email") {
          return "validation.emailInvalid";
        }
        return "validation.invalidFormat";

      case "too_small":
        if ("origin" in issue && issue.origin === "string") {
          if ("minimum" in issue && issue.minimum === 1) {
            return "validation.required";
          }
          return "validation.minLength";
        }
        return "validation.tooSmall";

      case "too_big":
        return "validation.tooBig";

      case "not_multiple_of":
        return "validation.invalid";

      case "unrecognized_keys":
        return "validation.invalid";

      default:
        return "validation.invalid";
    }
  },
});
