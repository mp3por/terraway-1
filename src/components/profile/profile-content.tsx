"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSignals } from "@preact/signals-react/runtime";
import { FButton } from "@/components/f_ui/f_button";
import { FCard } from "@/components/f_ui/f_card";
import { FLink } from "@/components/f_ui/f_link";
import { AvatarUpload } from "@/components/profile/avatar-upload";
import { PasswordForm } from "@/components/profile/password-form";
import { ProfileForm } from "@/components/profile/profile-form";
import { SignOutButton } from "@/components/profile/sign-out-button";
import { useAuthProfile } from "@/hooks/auth/use-auth-profile";
import { useAuthUser } from "@/hooks/auth/use-auth-user";
import { userHasEmailProvider } from "@shared/auth/user_has_email_provider";
import { userIsAnonymous } from "@shared/auth/user_is_anonymous";
import { displayDate } from "@shared/dates/display_date";
import { getRouteHref } from "@shared/routes";
import { FBadge } from "@/components/f_ui/f_badge";

export const ProfileContent: React.FC = () => {
  useSignals();
  const user = useAuthUser();
  const isAnonymous = userIsAnonymous({ user });
  const isRegistered = !isAnonymous;
  const hasEmailProvider = userHasEmailProvider({ user });
  const canChangePassword = hasEmailProvider && user.emailConfirmedAt;

  const profile = useAuthProfile();
  const locale = useLocale();
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");

  return (
    <FCard
      testid="profile-card"
      title={t("title")}
      description={t("description")}
      className="w-full max-w-md"
      headerClassName="text-center"
      contentClassName="space-y-6"
      footerClassName="flex flex-col gap-2"
      footer={
        <>
          {isRegistered && <SignOutButton />}
          <FLink testid="back-to-home-link" href={getRouteHref({ route: "home", locale })} className="w-full">
            <FButton testid="back-to-home-button" variant="ghost" className="w-full" label={tCommon("backToHome")} />
          </FLink>
        </>
      }
    >
      {isAnonymous && (
        <FBadge testid="anonymous-badge" variant="outline">
          {t("anonymous")}
        </FBadge>
      )}

      <AvatarUpload />
      <ProfileForm />

      {canChangePassword && <PasswordForm />}

      <div data-testid="member-since" className="text-muted-foreground text-center text-xs">
        {t("memberSince", { date: displayDate({ date: profile.createdAt, locale }) })}
      </div>
    </FCard>
  );
};
