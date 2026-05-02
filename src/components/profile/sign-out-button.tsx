"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSignals } from "@preact/signals-react/runtime";
import { useLocale, useTranslations } from "next-intl";
import { FButton } from "@/components/f_ui/f_button";
import { createSupabaseBrowserClient } from "@client/supabase/client_browser";
import { goToRoute } from "@shared/routes";

export const SignOutButton: React.FC = () => {
  useSignals();
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const locale = useLocale();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const t = useTranslations("profile");

  const handleSignOut = async () => {
    setSigningOut(true);
    goToRoute(router, { route: "home", locale, refreshRoute: false });
    await supabase.auth.signOut();
  };

  return (
    <FButton
      testid="sign-out-button"
      variant="outline"
      className="w-full"
      onClick={handleSignOut}
      loading={signingOut}
      label={signingOut ? t("signingOut") : t("signOut")}
    />
  );
};
