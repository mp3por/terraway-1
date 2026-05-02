import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { AUTH_SESSION_REFRESH_QUERY_PARAM, AUTH_SESSION_REFRESH_QUERY_VALUE } from "@shared/auth/session_refresh_query";

export type RouteName = "home" | "login" | "register" | "profile";

const ROUTE_PATHS: Record<RouteName, string> = {
  home: "",
  login: "/login",
  register: "/register",
  profile: "/profile",
};

export type RouteParams = {
  route: RouteName;
  locale: string;
  /** Append ?refresh=true to trigger auth session refresh on navigation */
  refreshAuthSession?: boolean;
  /** Call router.refresh() after navigation */
  refreshRoute?: boolean;
};

export function getRouteHref(params: RouteParams): string {
  const base = `/${params.locale}${ROUTE_PATHS[params.route]}`;
  const query = params.refreshAuthSession ? `?${AUTH_SESSION_REFRESH_QUERY_PARAM}=${AUTH_SESSION_REFRESH_QUERY_VALUE}` : "";
  return `${base}${query}`;
}

export function goToRoute(router: AppRouterInstance, params: RouteParams): void {
  router.push(getRouteHref(params));
  if (params.refreshRoute) {
    router.refresh();
  }
}
