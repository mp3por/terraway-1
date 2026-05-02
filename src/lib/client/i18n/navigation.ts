import { createNavigation } from "next-intl/navigation";
import { routing } from "@shared/routes/routing";

/**
 * Typed next-intl navigation bound to our routing config.
 *
 * Note: `Link`'s `href` is typed as `string` because we intentionally do not
 * configure `pathnames` on `defineRouting`. Route type-safety lives in
 * `@shared/routes/routes.ts`, which is the single source of truth for which
 * routes exist and what params they require. Always pass a `routes.*()` value
 * to `Link` / `redirect` / `getPathname` rather than a hardcoded string.
 */
export const { Link, redirect, useRouter, usePathname, getPathname } = createNavigation(routing);
