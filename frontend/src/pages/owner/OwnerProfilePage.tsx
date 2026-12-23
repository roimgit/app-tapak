import { useState, useEffect } from "react";
import OwnerPageHeader from "@/components/owner/OwnerPageHeader";
import ProfileSummaryCard from "@/components/owner/profile/ProfileSummaryCard";
import ProfileInfoForm from "@/components/owner/profile/ProfileInfoForm";
import ProfilePasswordForm from "@/components/owner/profile/ProfilePasswordForm";
import { useAuth } from "@/context/AuthContext";
import { Language, useLanguage } from "@/context/LanguageContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import {
  fetchOwnerProfile,
  OwnerProfileData,
  updateOwnerPassword,
  updateOwnerProfile,
} from "@/lib/owner-api";

export default function OwnerProfilePage() {
  const { updateUser } = useAuth();
  const { setLanguage } = useLanguage();
  const { settings } = useSiteSettings();
  const [profile, setProfile] = useState<OwnerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchOwnerProfile()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Gagal memuat profil akun.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveProfile = async (payload: {
    name: string;
    phone: string;
    preferredLanguage: Language | null;
  }) => {
    const updated = await updateOwnerProfile(payload);
    setProfile(updated);
    updateUser({
      name: updated.name,
      phone: updated.phone || null,
      preferredLanguage: updated.preferredLanguage,
    });
    setLanguage(updated.preferredLanguage || settings.defaultLanguage || "ID");
  };

  const handleUpdatePassword = async (payload: {
    currentPassword?: string;
    newPassword: string;
  }) => {
    const res = await updateOwnerPassword(payload);
    setProfile((prev) => (prev ? { ...prev, hasPassword: res.hasPassword } : prev));
  };

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <OwnerPageHeader
        breadcrumbLabel="Pengaturan Profil"
        title="Pengaturan Profil"
        badgeText={profile?.isVerified ? "Akun Terverifikasi" : "Mitra Pemilik"}
        description="Kelola informasi kontak WhatsApp, identitas pemilik, status paket aktif, dan keamanan kata sandi akun Anda."
      />

      {errorMsg && (
        <div className="p-3.5 rounded-[10px] bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {loading || !profile ? (
        <div className="bg-white rounded-[18px] p-12 text-center border border-[#E2E8F0] text-xs text-[#687280]">
          Memuat pengaturan profil Anda...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4">
            <ProfileSummaryCard profile={profile} />
          </div>
          <div className="lg:col-span-8 flex flex-col gap-6">
            <ProfileInfoForm
              key={profile.id}
              profile={profile}
              onSave={handleSaveProfile}
            />
            <ProfilePasswordForm
              hasPassword={profile.hasPassword}
              email={profile.email}
              name={profile.name}
              onUpdatePassword={handleUpdatePassword}
            />
          </div>
        </div>
      )}
    </main>
  );
}
