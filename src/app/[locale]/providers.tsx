// app/providers.tsx  (client)
"use client";

import "@shared/zod/zod-error-map";
import { AuthProvider } from "@/components/auth/auth-provider";
import { UserAnonymousBanner } from "@/components/auth/banners/user-anonymous-banner";
import { UserMustSetPasswordBanner } from "@/components/auth/banners/user-must-set-password-banner";
import { UserMustVerifyEmailBanner } from "@/components/auth/banners/user-must-verify-email-banner";

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <UserAnonymousBanner />
      <UserMustVerifyEmailBanner />
      <UserMustSetPasswordBanner />
      {children}
    </AuthProvider>
  );
}

export default Providers;
