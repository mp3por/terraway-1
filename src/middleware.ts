import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { updateSession, getSessionUser } from "@server/supabase/middleware";
import { routing } from "@shared/routes/routing";
import { routes } from "@shared/routes/routes";
import { locales, defaultLocale } from "@shared/i18n/config";

const intlMiddleware = createMiddleware(routing);

const PUBLIC_PATHS = [routes.login()];

function extractLocale(pathname: string): { locale: string; localelessPath: string } {
  for (const locale of locales) {
    if (pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`) {
      const localelessPath = pathname.slice(`/${locale}`.length) || "/";
      return { locale, localelessPath };
    }
  }
  return { locale: defaultLocale, localelessPath: pathname };
}

export async function middleware(request: NextRequest) {
  // 1. Run next-intl middleware for locale detection and redirect
  const intlResponse = intlMiddleware(request);

  // 2. If next-intl issued a redirect, return it immediately
  //    (no need to refresh Supabase session on redirects)
  if (intlResponse.headers.get("location")) {
    return intlResponse;
  }

  // 3. Layer Supabase session refresh onto the intl response
  const response = await updateSession(request, intlResponse as NextResponse);

  // 4. Auth guard
  const { locale, localelessPath } = extractLocale(request.nextUrl.pathname);
  const isPublicPath = PUBLIC_PATHS.includes(localelessPath);

  const user = await getSessionUser(request);

  if (!user && !isPublicPath) {
    // Unauthenticated user on a protected route → redirect to login
    const loginUrl = new URL(`/${locale}${routes.login()}`, request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (user && localelessPath === routes.login()) {
    // Authenticated user landing on login → redirect to profile
    const profileUrl = new URL(`/${locale}${routes.profile()}`, request.url);
    return NextResponse.redirect(profileUrl);
  }

  return response;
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
