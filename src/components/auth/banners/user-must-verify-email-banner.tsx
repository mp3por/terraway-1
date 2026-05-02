// components/EmailVerificationBanner.tsx
"use client";

import { useSignals } from "@preact/signals-react/runtime";
import { useTranslations } from "next-intl";
import { useAuthUser } from "@/hooks/auth/use-auth-user";
import { userNeedsEmailVerification } from "@shared/auth/user_needs_email_verification";

export const UserMustVerifyEmailBanner: React.FC = () => {
  useSignals();
  const user = useAuthUser();
  const needsEmailVerification = userNeedsEmailVerification({ user });
  const t = useTranslations("auth.banners");
  if (!needsEmailVerification) return null;

  return (
    <div className="rounded-md border p-3 text-sm" data-testid="verify-email-banner">
      {t("verifyEmail")}
    </div>
  );
};
