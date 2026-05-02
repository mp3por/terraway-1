import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { updateSession } from "@server/supabase/middleware";
import { locales, defaultLocale } from "@shared/i18n/config";

const intlMiddleware = createIntlMiddleware({
  locales,
  defaultLocale,
  localeDetection: true,
  localePrefix: "always",
});

export async function middleware(request: NextRequest) {
  // 1. Run next-intl middleware for locale detection and redirect
  const intlResponse = intlMiddleware(request);

  // 2. If next-intl issued a redirect, return it immediately
  //    (no need to refresh Supabase session on redirects)
  if (intlResponse.headers.get("location")) {
    return intlResponse;
  }

  // 3. Otherwise, layer Supabase session refresh onto the intl response
  return await updateSession(request, intlResponse as NextResponse);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes — no locale prefix needed)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - static assets (images)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
