import { setRequestLocale } from "next-intl/server";
import { ProfileContent } from "@/components/profile/profile-content";

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <ProfileContent />
    </div>
  );
}
