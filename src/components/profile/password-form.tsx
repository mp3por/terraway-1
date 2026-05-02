"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSignals } from "@preact/signals-react/runtime";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PutSetPasswordResponseDataSuccess } from "@/app/api/auth/password/route";
import { FButton } from "@/components/f_ui/f_button";
import { FForm } from "@/components/f_ui/f_form";
import { apiClient, getApiErrorMessage } from "@client/api/client";
import { profileFromApi } from "@shared/domain/profile/profile_api";
import { type PasswordFormData, passwordFormDataSchema } from "@shared/validations/password_form_data_schema";
import { profileSig } from "../signals";

const PASSWORD_FORM_ID = "password-form";

export const PasswordForm: React.FC = () => {
  useSignals();
  const [error, setError] = useState<string | null>(null);
  const [formDisabled, setFormDisabled] = useState(false);
  const router = useRouter();
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");

  const passwordFields = [{ name: "password" as const, label: t("password"), type: "password" as const }];

  const form = useForm<PasswordFormData>({
    resolver: zodResolver(passwordFormDataSchema),
    defaultValues: {
      password: "",
    },
    disabled: formDisabled,
  });

  const onSubmit = async (data: PasswordFormData) => {
    setError(null);
    setFormDisabled(true);

    try {
      const response = await apiClient.put<PutSetPasswordResponseDataSuccess>("/api/auth/password", {
        password: data.password,
      });
      profileSig.value = profileFromApi(response.data.data.profile);
      form.reset({ password: "" });
      toast.success(t("passwordUpdateSuccess"));
      setError(null);
      startTransition(() => router.refresh());
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setFormDisabled(false);
    }
  };

  return (
    <div data-testid="password-form-container">
      {error && (
        <div data-testid="password-form-error" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-500 dark:bg-red-950">
          {error}
        </div>
      )}
      <FForm testId={PASSWORD_FORM_ID} form={form} fields={passwordFields} onSubmit={onSubmit} className="space-y-4" />
      <FButton
        testid="password-save-button"
        type="submit"
        formId={PASSWORD_FORM_ID}
        label={formDisabled ? tCommon("saving") : tCommon("save")}
        loading={formDisabled}
        className="mt-4"
      />
    </div>
  );
};
