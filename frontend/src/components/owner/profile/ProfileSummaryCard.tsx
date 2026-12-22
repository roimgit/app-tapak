import { Link } from "react-router-dom";
import { ShieldCheck, CreditCard, Building2, ArrowRight, Mail } from "lucide-react";
import type { OwnerProfileData } from "@/lib/owner-api";

interface ProfileSummaryCardProps {
  profile: OwnerProfileData;
}

const PROVIDER_LABELS: Record<string, string> = {
  email: "Email & Kata Sandi",
  google: "Google OAuth",
  kakao: "KakaoTalk OAuth",
  admin: "Administrator Sistem",
};

export default function ProfileSummaryCard({ profile }: ProfileSummaryCardProps) {
  const initialLetter = (profile.name || profile.email || "M").charAt(0).toUpperCase();
  const isAdmin = profile.role === "SUPER_ADMIN" || profile.role === "ADMIN";
  const providerLabel = PROVIDER_LABELS[profile.authProvider] || "Akun Tapak";
  const joinedLabel = profile.joinedAt
    ? new Date(profile.joinedAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#3D77EE] text-white font-extrabold text-xl flex items-center justify-center shrink-0">
            {initialLetter}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-[#111827] truncate">{profile.name}</h2>
            <p className="text-xs text-[#687280] flex items-center gap-1 truncate mt-0.5">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{profile.email}</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#3D77EE] border border-blue-100">
                {isAdmin ? "Super Admin" : "Mitra Pemilik"}
              </span>
              {profile.isVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" />
                  Terverifikasi
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#687280]">Metode Masuk</span>
            <span className="font-semibold text-[#111827]">{providerLabel}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#687280]">Total Properti</span>
            <span className="font-semibold text-[#111827] inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-[#3D77EE]" />
              {profile.propertyCount} Unit
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#687280]">Bergabung Sejak</span>
            <span className="font-semibold text-[#111827]">{joinedLabel}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#3D77EE]" />
          <h3 className="text-sm font-bold text-[#111827]">Status Paket Lapak</h3>
        </div>

        {profile.subscription ? (
          <div className="p-3.5 rounded-[12px] bg-[#F3F6FB] border border-[#E2E8F0] space-y-1.5 text-xs">
            <span className="font-extrabold text-[#3D77EE] block">
              {profile.subscription.packageName}
            </span>
            <p className="text-[#111827]">
              Kuota Terpakai:{" "}
              <strong>
                {profile.subscription.quotaUsed} / {profile.subscription.quotaTotal}
              </strong>{" "}
              unit
            </p>
            <p className="text-[#687280]">
              Berlaku hingga{" "}
              {new Date(profile.subscription.endDate).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#687280]">
            Belum ada paket kuota aktif. Pilih paket iklan untuk menayangkan lebih banyak unit.
          </p>
        )}

        <Link
          to="/owner/paket-iklan"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D77EE] hover:text-[#2B55AB]"
        >
          <span>Kelola Paket Iklan</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
