"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PostAvatarResponseDataSuccess } from "@/app/api/profile/avatar/route";
import { FAvatar } from "@/components/f_ui/f_avatar";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/f_ui/f_form";
import { FInputFile, type FInputFileHandle } from "@/components/f_ui/f_input_file";
import { useAuthProfile } from "@/hooks/auth/use-auth-profile";
import { formDataClient, getApiErrorMessage } from "@client/api/client";
import { profileFromApi } from "@shared/domain/profile/profile_api";
import { avatarBodySchema, ALLOWED_EXTENSIONS } from "@shared/validations/avatar_body_schema";
import { profileSig } from "../signals";

type AvatarFormValues = {
  avatar: File | null;
};

const ACCEPT_EXTENSIONS = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",");

export function AvatarUpload() {
  const profile = useAuthProfile();
  const avatarUrl = profile.avatarUrl;
  const fullName = profile.fullName;
  const t = useTranslations("profile.avatar");

  const avatarFormSchema = z.object({
    avatar: z.union([z.null(), avatarBodySchema.shape.avatar]).refine((v): v is File => v !== null, t("selectFile")),
  }) satisfies z.ZodType<{ avatar: File }>;

  const [formDisabled, setFormDisabled] = useState(false);
  const fileInputRef = useRef<FInputFileHandle | null>(null);

  const form = useForm<AvatarFormValues>({
    resolver: zodResolver(avatarFormSchema),
    defaultValues: { avatar: null },
    disabled: formDisabled,
  });

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const onUpload = async (data: AvatarFormValues) => {
    if (!data.avatar) return;
    setFormDisabled(true);
    form.clearErrors();

    try {
      const formData = new FormData();
      formData.append("avatar", data.avatar);

      const res = await formDataClient.post<PostAvatarResponseDataSuccess>("/api/profile/avatar", formData);

      profileSig.value = profileFromApi(res.data.data.profile);
      form.reset({ avatar: null });
      fileInputRef.current?.reset();
      toast.success(t("uploadSuccess"));
    } catch (err) {
      form.setError("avatar", { message: getApiErrorMessage(err, t("uploadError")) });
    } finally {
      setFormDisabled(false);
    }
  };

  return (
    <Form {...form}>
      <form className="flex flex-col items-center gap-4">
        <FAvatar testid="avatar-display" src={avatarUrl} alt={fullName || t("alt")} fallback={getInitials(fullName)} size="xl" />

        <FormField
          control={form.control}
          name="avatar"
          render={({ field: { onChange, ref, value: _value, ...field } }) => (
            <FormItem className="flex flex-col items-center">
              <FormControl>
                <FInputFile
                  ref={(handle) => {
                    ref(handle);
                    fileInputRef.current = handle;
                  }}
                  testid="avatar-file-input"
                  accept={ACCEPT_EXTENSIONS}
                  onFileSelect={(file) => {
                    onChange(file);
                    void form.handleSubmit(onUpload)();
                  }}
                  buttonTestid="avatar-upload-button"
                  buttonLabel={formDisabled ? t("uploading") : t("changeAvatar")}
                  buttonVariant="outline"
                  buttonLoading={formDisabled}
                  disabled={formDisabled}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
