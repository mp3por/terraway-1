// Page routes — single source of truth for which routes exist.
//
// Rules:
//  - Builders return locale-less paths; next-intl injects the locale prefix
//    at render time via `@client/i18n/navigation`'s Link/redirect/getPathname.
//  - Single options-object signature (project standard, see CODING_STANDARDS_CROSS_CUTTING.md § Call shape).
//  - Optional generic `query` field; serialized via `buildQueryString`.
//  - Strict inventory: a route lives here only when its page exists in the app.

import { buildQueryString, type QueryParams } from "./build_query_string";

export const routes = {
  home: (params?: { query?: QueryParams }) => `/${buildQueryString(params?.query)}`,
  login: (params?: { query?: QueryParams }) => `/login${buildQueryString(params?.query)}`,
  profile: (params?: { query?: QueryParams }) => `/profile${buildQueryString(params?.query)}`,
} as const;
