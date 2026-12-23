import { useState } from "react";
import { Lock, CheckCircle2 } from "lucide-react";
import PasswordStrengthMeter from "@/components/auth/PasswordStrengthMeter";
import { evaluatePasswordStrength } from "@/lib/auth-validation";

interface ProfilePasswordFormProps {
  hasPassword: boolean;
  email?: string;
  name?: string;
  onUpdatePassword: (payload: {
    currentPassword?: string;
    newPassword: string;
  }) => Promise<void>;
}

export default function ProfilePasswordForm({
  hasPassword,
  email,
  name,
  onUpdatePassword,
}: ProfilePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwCheck = evaluatePasswordStrength(newPassword, { email, name });
    if (!pwCheck.isValid) {
      setFeedback({
        type: "error",
        text: pwCheck.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: "error", text: "Konfirmasi kata sandi tidak cocok." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await onUpdatePassword({
        currentPassword: hasPassword ? currentPassword : undefined,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({ type: "success", text: "Kata sandi akun berhasil diperbarui." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memperbarui kata sandi.",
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
          <Lock className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-[#111827]">Keamanan &amp; Kata Sandi</h3>
          <p className="text-xs text-[#687280]">
            {hasPassword
              ? "Perbarui kata sandi secara berkala untuk menjaga keamanan akun."
              : "Akun Anda terdaftar via OAuth. Anda dapat menambahkan kata sandi untuk login email."}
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

      {hasPassword && (
        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">
            Kata Sandi Saat Ini
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            placeholder="Masukkan kata sandi saat ini"
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">Kata Sandi Baru</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Minimal 8 karakter"
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#111827] block mb-1.5">
            Konfirmasi Kata Sandi Baru
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Ulangi kata sandi baru"
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-xs text-[#111827] outline-none focus:border-[#3D77EE]"
          />
        </div>
      </div>

      <PasswordStrengthMeter password={newPassword} email={email} name={name} />

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-[10px] bg-[#111827] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? "Memperbarui..." : hasPassword ? "Perbarui Kata Sandi" : "Atur Kata Sandi"}
        </button>
      </div>
    </form>
  );
}
