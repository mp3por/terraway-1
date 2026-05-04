"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { performSignIn } from "@client/auth/perform_sign_in_browser";
import { FButton } from "@client/components/f_button/f_button";
import { FCard } from "@client/components/f_card/f_card";
import { FForm } from "@client/components/f_form/f_form";
import { useRouter } from "@client/i18n/navigation";
import { createSupabaseBrowserClient } from "@client/supabase/client_browser";
import { routes } from "@shared/routes/routes";
import { loginFormDataSchema, type LoginFormData } from "@shared/validations/login_form_data_schema";

export function LoginForm() {
  const t = useTranslations("auth.login");
  const tFields = useTranslations("auth.fields");
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginFormDataSchema),
    defaultValues: { email: "", password: "" },
  });

  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(data: LoginFormData) {
    setError(null);
    const result = await performSignIn({ data, supabase });
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.push(routes.profile());
  }

  return (
    <FCard testid="login-form" title={t("title")} description={t("description")}>
      <FForm
        testId="login-form-fields"
        form={form}
        fields={[
          {
            name: "email",
            label: tFields("email"),
            type: "email",
            placeholder: tFields("emailPlaceholder"),
          },
          {
            name: "password",
            label: tFields("password"),
            type: "password",
            placeholder: tFields("passwordPlaceholder"),
          },
        ]}
        onSubmit={onSubmit}
      />
      {error != null && (
        <div data-testid="login-error" className="mt-2 text-sm text-destructive">
          {error}
        </div>
      )}
      <FButton
        testid="login-submit-button"
        type="submit"
        formId="login-form-fields"
        label={isSubmitting ? t("signingIn") : t("signIn")}
        loading={isSubmitting}
        className="mt-4 w-full"
      />
    </FCard>
  );
}
