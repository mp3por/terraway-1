"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { locales, type Locale } from "@shared/i18n/config";

const LOCALE_LABELS: Record<Locale, string> = {
  bg: "BG",
  en: "EN",
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (newLocale: Locale) => {
    // Replace the current locale prefix in the pathname with the new one
    const segments = pathname.split("/");
    segments[1] = newLocale;
    router.push(segments.join("/"));
  };

  return (
    <div className="flex items-center gap-1">
      {locales.map((loc) => (
        <button
          key={loc}
          onClick={() => switchLocale(loc)}
          disabled={locale === loc}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
            locale === loc ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          {LOCALE_LABELS[loc]}
        </button>
      ))}
    </div>
  );
}
