import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { type Locale, locales, defaultLocale } from "@shared/i18n/config";

const messageImports = {
  bg: () => import("./messages/bg.json"),
  en: () => import("./messages/en.json"),
} as const satisfies Record<Locale, () => Promise<{ default: Record<string, unknown> }>>;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(locales, requested) ? requested : defaultLocale;

  const messages = (await messageImports[locale]()).default;

  return {
    locale,
    messages,
  };
});
