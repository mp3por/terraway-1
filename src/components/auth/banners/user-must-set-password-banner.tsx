// components/MustSetPasswordBanner.tsx
"use client";

import { useSignals } from "@preact/signals-react/runtime";
import { useTranslations } from "next-intl";
import { useAuthProfile } from "@/hooks/auth/use-auth-profile";
import { useAuthUser } from "@/hooks/auth/use-auth-user";
import { userMustSetPassword } from "@shared/auth/user_must_set_password";

export const UserMustSetPasswordBanner: React.FC = () => {
  useSignals();
  const profile = useAuthProfile();
  const user = useAuthUser();
  const needsPassword = userMustSetPassword({ profile, user });
  const t = useTranslations("auth.banners");
  if (!needsPassword) return null;

  return (
    <div className="rounded-md border p-3 text-sm" data-testid="must-set-password-banner">
      {t("setPassword")}
    </div>
  );
};
