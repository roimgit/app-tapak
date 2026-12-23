import { useState } from "react";
import { User, Phone, Save, CheckCircle2 } from "lucide-react";
import type { OwnerProfileData } from "@/lib/owner-api";
import { validateIndonesianPhone } from "@/lib/auth-validation";

interface ProfileInfoFormProps {
  profile: OwnerProfileData;
  onSave: (payload: {
    name: string;
    phone: string;
    preferredLanguage: "ID" | "KOR" | "ENG" | null;
  }) => Promise<void>;
}

export default function ProfileInfoForm({ profile, onSave }: ProfileInfoFormProps) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [preferredLanguage, setPreferredLanguage] = useState<"" | "ID" | "KOR" | "ENG">(
    profile.preferredLanguage || ""
  );
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const trimmedPhone = phone.trim();
  const phoneCheck = trimmedPhone ? validateIndonesianPhone(trimmedPhone) : null;
  const showPhoneError = phoneTouched && phoneCheck !== null && !phoneCheck.valid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneTouched(true);
    if (phoneCheck && !phoneCheck.valid) {
      setFeedback({
        type: "error",
        text: phoneCheck.error || "Format nomor WhatsApp/telepon tidak valid.",
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSave({
        name,
        phone: phoneCheck ? phoneCheck.normalized : "",
        preferredLanguage: preferredLanguage || null,
      });
      if (phoneCheck) {
        setPhone(phoneCheck.normalized);
      }
      setFeedback({ type: "success", text: "Perubahan profil berhasil disimpan." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan profil.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 space-y-5"
    >
      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-[10px] bg-blue-50 text-[#3D77EE] flex items-center justify-center">
          <User className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-[#111827]">Informasi Kontak &amp; Identitas</h3>
          <p className="text-xs text-[#687280]">
            Data ini digunakan pada profil pemilik dan komunikasi calon penyewa.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-[10px] border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">Nama Lengkap</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={100}
            placeholder="Nama pemilik atau agen"
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">
            Nomor WhatsApp / Telepon
          </label>
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] border ${
              showPhoneError
                ? "border-red-400 focus-within:border-red-500"
                : "border-[#E2E8F0] focus-within:border-[#3D77EE]"
            }`}
          >
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setPhoneTouched(true)}
              placeholder="081277889900"
              className="w-full bg-transparent outline-none text-xs text-[#111827]"
            />
          </div>
          {showPhoneError && phoneCheck?.error && (
            <p className="mt-1 text-[11px] font-medium text-red-600">{phoneCheck.error}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">Alamat Email Akun</label>
          <input
            type="email"
            value={profile.email}
            disabled
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] bg-[#F3F6FB] text-xs text-[#687280] cursor-not-allowed"
          />
          <span className="text-[11px] text-[#687280] mt-1 block">
            Email utama terhubung dengan sesi autentikasi dan tidak dapat diubah langsung.
          </span>
        </div>

        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">
            Bahasa Default Saat Login
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as "" | "ID" | "KOR" | "ENG")}
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] bg-white text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
          >
            <option value="">Ikuti Default Platform</option>
            <option value="ID">Indonesia (ID)</option>
            <option value="KOR">한국어 (KOR)</option>
            <option value="ENG">English (ENG)</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
        </button>
      </div>
    </form>
  );
}
