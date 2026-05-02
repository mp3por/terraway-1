import { defineRouting } from "next-intl/routing";
import { locales, defaultLocale } from "@shared/i18n/config";

/**
 * next-intl runtime routing configuration.
 *
 * Single source of truth for locales, default locale, and locale prefix
 * behavior. Consumed by:
 *  - `src/middleware.ts` via `createMiddleware(routing)` (server, edge runtime)
 *  - `src/lib/server/i18n/request.ts` via `routing.locales` / `routing.defaultLocale`
 *  - `src/lib/client/i18n/navigation.ts` via `createNavigation(routing)` (client)
 *
 * `pathnames` is intentionally not configured. The route inventory and
 * type-safety for which routes exist + their required params live in
 * `@shared/routes/routes.ts`. See `docs/engineering/decisions.md` (Routing).
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
});
