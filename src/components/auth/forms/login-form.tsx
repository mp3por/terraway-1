"use client";

import { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSignals } from "@preact/signals-react/runtime";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FButton } from "@/components/f_ui/f_button";
import { FCard } from "@/components/f_ui/f_card";
import { FForm } from "@/components/f_ui/f_form";
import { FLink } from "@/components/f_ui/f_link";
import { useAuthUser } from "@/hooks/auth/use-auth-user";
import { type LoginFormData, loginFormDataSchema } from "@client/auth/login_form_data_schema";
import { performLogin } from "@client/auth/login_handler_browser";
import { createSupabaseBrowserClient } from "@client/supabase/client_browser";
import { userIsAnonymous } from "@shared/auth/user_is_anonymous";
import { getRouteHref, goToRoute } from "@shared/routes";

const LOGIN_FORM_ID = "login-form-2-form";

export const LoginForm: React.FC = () => {
  useSignals();
  const user = useAuthUser();
  const isAnonymous = userIsAnonymous({ user });
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const locale = useLocale();
  const t = useTranslations("auth.login");
  const tFields = useTranslations("auth.fields");

  const loginFields = [
    { name: "email" as const, label: tFields("email"), type: "email" as const, placeholder: tFields("emailPlaceholder") },
    { name: "password" as const, label: tFields("password"), type: "password" as const, placeholder: tFields("passwordPlaceholder") },
  ];

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginFormDataSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setError(null);

    try {
      const result = await performLogin({ data, isAnonymous, supabase });

      if (result.success) {
        toast.success(t("successToast"));
        startTransition(() => {
          goToRoute(router, {
            route: "profile",
            locale,
            refreshAuthSession: true,
            refreshRoute: true,
          });
        });
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : t("errorFallback");
      toast.error(message);
      setError(message);
    }
  };

  return (
    <FCard
      title={t("title")}
      description={t("description")}
      className="w-full max-w-md"
      contentClassName="space-y-4"
      testid="login-form-2"
      footer={
        <>
          <FButton
            testid="login-button"
            type="submit"
            formId={LOGIN_FORM_ID}
            label={t("signIn")}
            loading={form.formState.isSubmitting}
            className="w-full"
          />
          <p className="text-muted-foreground text-sm">
            {t("noAccount")}{" "}
            <FLink testid="register-link" href={getRouteHref({ route: "register", locale })} className="text-primary hover:underline">
              {t("register")}
            </FLink>
          </p>
        </>
      }
      footerClassName="flex flex-col gap-4"
    >
      {isAnonymous && (
        <div
          data-testid="login-form-2-anonymous-notice"
          className="rounded-md bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-950 dark:text-amber-300"
        >
          {t("anonymousNotice", { userId: user.id })}
        </div>
      )}

      {error && (
        <div data-testid="login-form-2-error" className="rounded-md bg-red-50 p-3 text-sm text-red-500 dark:bg-red-950">
          {error}
        </div>
      )}
      <FForm testId={LOGIN_FORM_ID} form={form} fields={loginFields} onSubmit={onSubmit} className="space-y-4" />
    </FCard>
  );
};
