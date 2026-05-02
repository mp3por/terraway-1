import { getTranslations, setRequestLocale } from "next-intl/server";
import { FLink } from "@/components/f_ui/f_link";
import { createSupabaseServerComponentClient } from "@server/supabase/client_server_components";
import { authUserFromAuth } from "@shared/domain/auth_user/auth_user";
import { getRouteHref } from "@shared/routes";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const tCommon = await getTranslations("common");

  const supabase = await createSupabaseServerComponentClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const authUser = user ? authUserFromAuth(user) : null;
  const isAnonymous = authUser ? (authUser.isAnonymous ?? !authUser.email) : false;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="text-4xl font-bold">{t("welcome")}</h1>
      <p className="text-muted-foreground">{t("subtitle")}</p>

      <div className="flex gap-4">
        {authUser && !isAnonymous ? (
          <FLink testid="home-profile-link" href={getRouteHref({ route: "profile", locale })} variant="default">
            {t("goToProfile")}
          </FLink>
        ) : (
          <>
            <FLink testid="home-login-link" href={getRouteHref({ route: "login", locale })} variant="outline">
              {t("login")}
            </FLink>
            <FLink testid="home-register-link" href={getRouteHref({ route: "register", locale })} variant="default">
              {t("register")}
            </FLink>
          </>
        )}
      </div>
      {isAnonymous && (
        <p className="text-muted-foreground text-sm">
          {tCommon("or")}{" "}
          <FLink testid="home-guest-link" href={getRouteHref({ route: "profile", locale })} className="hover:text-foreground underline">
            {t("continueAsGuest")}
          </FLink>
        </p>
      )}
    </div>
  );
}
