// components/AnonymousUserBanner.tsx
"use client";

import Link from "next/link";
import { useSignals } from "@preact/signals-react/runtime";
import { useLocale, useTranslations } from "next-intl";
import { useAuthUser } from "@/hooks/auth/use-auth-user";
import { userIsAnonymous } from "@shared/auth/user_is_anonymous";
import { getRouteHref } from "@shared/routes";

export const UserAnonymousBanner: React.FC = () => {
  useSignals();
  const user = useAuthUser();
  const isAnonymous = userIsAnonymous({ user });
  const locale = useLocale();
  const t = useTranslations("auth.banners");
  if (!isAnonymous) return null;

  return (
    <div className="rounded-md border p-3 text-sm" data-testid="anonymous-banner">
      {t("anonymous")}
      <Link href={getRouteHref({ route: "register", locale })}>{t("anonymousRegister")}</Link>
      {t("anonymousOr")}
      <Link href={getRouteHref({ route: "login", locale })}>{t("anonymousLogin")}</Link>
    </div>
  );
};
