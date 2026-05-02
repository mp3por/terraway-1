"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSignals } from "@preact/signals-react/runtime";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PutProfileResponseDataSuccess } from "@/app/api/profile/route";
import { FButton } from "@/components/f_ui/f_button";
import { FForm } from "@/components/f_ui/f_form";
import { useAuthProfile } from "@/hooks/auth/use-auth-profile";
import { apiClient, getApiErrorMessage } from "@client/api/client";
import { profileFromApi } from "@shared/domain/profile/profile_api";
import { type ProfileFormData, profileFormDataSchema } from "@shared/validations/profile_form_data_schema";
import { profileSig } from "../signals";

const PROFILE_FORM_ID = "profile-form";

export const ProfileForm: React.FC = () => {
  useSignals();
  const profile = useAuthProfile();
  const [error, setError] = useState<string | null>(null);
  const [formDisabled, setFormDisabled] = useState(false);
  const router = useRouter();
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");

  const profileFields = [{ name: "fullName" as const, label: t("fullName"), type: "text" as const }];

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormDataSchema),
    defaultValues: {
      fullName: profile?.fullName ?? "",
    },
    disabled: formDisabled,
  });

  const onSubmit = async (data: ProfileFormData) => {
    setError(null);
    setFormDisabled(true);

    try {
      const response = await apiClient.put<PutProfileResponseDataSuccess>("/api/profile", {
        fullName: data.fullName,
      });
      profileSig.value = profileFromApi(response.data.data.profile);
      form.reset({ fullName: response.data.data.profile.fullName ?? "" });
      toast.success(t("profileUpdateSuccess"));
      setError(null);
      startTransition(() => router.refresh());
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setFormDisabled(false);
    }
  };

  return (
    <div data-testid="profile-form-container">
      {error && (
        <div data-testid="profile-form-error" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-500 dark:bg-red-950">
          {error}
        </div>
      )}
      <FForm testId={PROFILE_FORM_ID} form={form} fields={profileFields} onSubmit={onSubmit} className="space-y-4" />
      <FButton
        testid="profile-save-button"
        type="submit"
        formId={PROFILE_FORM_ID}
        label={formDisabled ? tCommon("saving") : tCommon("save")}
        loading={formDisabled}
        className="mt-4"
      />
    </div>
  );
};
