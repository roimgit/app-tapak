import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, KeyRound } from "lucide-react";
import { resetPasswordApi } from "@/lib/auth-api";
import PasswordStrengthMeter from "@/components/auth/PasswordStrengthMeter";
import { evaluatePasswordStrength } from "@/lib/auth-validation";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token") || "";
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Alamat email wajib diisi.");
      return;
    }

    if (!token && otpCode.replace(/\D/g, "").length !== 6) {
      setError("Masukkan kode OTP 6 digit dari email Anda.");
      return;
    }

    const pwCheck = evaluatePasswordStrength(password, { email });
    if (!pwCheck.isValid) {
      setError(pwCheck.errors[0] || "Kata sandi baru belum memenuhi syarat keamanan.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok dengan kata sandi baru.");
      return;
    }

    setIsLoading(true);
    try {
      await resetPasswordApi({
        ...(token ? { token } : { code: otpCode.replace(/\D/g, "").slice(0, 6) }),
        email: email.trim(),
        newPassword: password,
      });
      setIsSuccess(true);
      setTimeout(() => {
        navigate("/login?reset=success");
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengatur ulang kata sandi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pb-6">
        <Link to="/" className="flex items-center gap-1 group">
          <span
            translate="no"
            className="notranslate brand-wordmark text-2xl font-black tracking-tight text-[#111827]"
          >
            Tapak<span className="text-[#3D77EE]">.</span>
          </span>
          <span className="ml-2 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#3D77EE] bg-blue-50 border border-blue-100 rounded-md">
            Atur Ulang Sandi
          </span>
        </Link>
        <Link
          to="/login"
          className="text-xs font-semibold text-[#687280] hover:text-[#3D77EE] transition-colors"
        >
          ← Kembali ke Login
        </Link>
      </div>

      {/* Card */}
      <div className="max-w-md w-full mx-auto bg-white rounded-[20px] sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-[14px] bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-3 text-[#3D77EE]">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
            Buat Kata Sandi Baru
          </h1>
          <p className="text-xs text-[#687280] mt-1.5 leading-relaxed">
            Atur ulang kata sandi untuk akun <span className="font-semibold text-[#111827]">{email || "Anda"}</span>.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[12px] bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {isSuccess ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#111827]">
              Kata Sandi Berhasil Diperbarui!
            </h3>
            <p className="text-xs text-[#687280]">
              Mengarahkan Anda kembali ke halaman login...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {(!token || !initialEmail) && (
              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1.5">
                  Alamat Email Akun
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@domain.com"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE]"
                />
              </div>
            )}
            {!token && (
              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1.5">
                  Kode OTP 6 Digit dari Email
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-sm font-mono font-bold tracking-widest text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter..."
                  required
                  minLength={8}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1.5"
                  aria-label="Toggle Password"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-[#3D77EE]" />
                  ) : (
                    <Eye className="w-4 h-4 text-slate-500" />
                  )}
                </button>
              </div>
              <PasswordStrengthMeter password={password} email={email} />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru..."
                  required
                  minLength={8}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1.5"
                  aria-label="Toggle Confirm Password"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4 text-[#3D77EE]" />
                  ) : (
                    <Eye className="w-4 h-4 text-slate-500" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs sm:text-sm rounded-[10px] shadow-sm shadow-blue-500/20 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-4"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-[1.5px] border-white/30 border-t-white animate-spin" />
                  <span>Memproses...</span>
                </div>
              ) : (
                <>
                  <span>Simpan Kata Sandi Baru</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Footer Assurance */}
      <div className="max-w-md w-full mx-auto text-center pt-6">
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#687280]">
          <ShieldCheck className="w-4 h-4 text-[#3D77EE]" />
          <span>Keamanan Data & Privasi Terproteksi Enkripsi SSL 256-bit</span>
        </div>
      </div>
    </div>
  );
}
