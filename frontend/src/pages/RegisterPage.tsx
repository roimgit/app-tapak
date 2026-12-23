import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import LanguageToggle from "@/components/layout/LanguageToggle";
import VerifyOtpBox from "@/components/auth/VerifyOtpBox";
import PasswordStrengthMeter from "@/components/auth/PasswordStrengthMeter";
import {
  evaluatePasswordStrength,
  validateEmailAddress,
  validateIndonesianPhone,
} from "@/lib/auth-validation";

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<"" | "ID" | "KOR" | "ENG">("");
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const emailCheck = validateEmailAddress(email);
  const phoneCheck = validateIndonesianPhone(phone);
  const passwordCheck = evaluatePasswordStrength(password, { email, name });
  const showEmailError = (emailTouched || submitted) && email.trim().length > 0 && !emailCheck.valid;
  const showPhoneError = (phoneTouched || submitted) && phone.trim().length > 0 && !phoneCheck.valid;

  // Success State
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [devVerificationLink, setDevVerificationLink] = useState<string | null>(null);
  const [sandboxNotice, setSandboxNotice] = useState<string | null>(null);
  const [deliveredViaResend, setDeliveredViaResend] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage("Nama lengkap wajib diisi.");
      return;
    }

    if (!emailCheck.valid) {
      setErrorMessage(emailCheck.error || "Format alamat email tidak valid.");
      return;
    }

    if (!phoneCheck.valid) {
      setErrorMessage(phoneCheck.error || "Format nomor WhatsApp / HP tidak valid.");
      return;
    }

    if (!passwordCheck.isValid) {
      setErrorMessage(passwordCheck.errors[0] || "Kata sandi belum memenuhi syarat keamanan.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok dengan kata sandi.");
      return;
    }

    if (!agreeTerms) {
      setErrorMessage("Anda harus menyetujui Ketentuan Layanan & Kebijakan Privasi.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: emailCheck.normalized,
          phone: phoneCheck.normalized,
          password,
          preferredLanguage: preferredLanguage || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "Gagal melakukan pendaftaran.");
        setIsLoading(false);
        return;
      }

      setRegisteredEmail(data.email || email);
      setDeliveredViaResend(Boolean(data.deliveredViaResend));
      if (data.verificationLink) {
        setDevVerificationLink(data.verificationLink);
      }
      if (data.notice) {
        setSandboxNotice(data.notice);
      }

      setRegisteredSuccess(true);
      setIsLoading(false);
    } catch {
      setErrorMessage("Terjadi gangguan koneksi internet. Silakan coba lagi.");
      setIsLoading(false);
    }
  };

  const loginHref = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectParam)}`
    : "/login";

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pb-6">
        <Link to="/" className="flex items-center gap-1 group">
          <span
            translate="no"
            className="notranslate brand-wordmark text-2xl font-black tracking-tight text-[#111827]"
          >
            Tapak<span className="text-[#3D77EE]">.</span>
          </span>
          <span className="ml-2 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#3D77EE] bg-blue-50 border border-blue-100 rounded-md">
            Daftar Akun
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link
            to="/"
            className="text-xs font-semibold text-[#687280] hover:text-[#3D77EE] transition-colors"
          >
            ← Beranda
          </Link>
        </div>
      </div>

      {/* Main Registration Card */}
      <div className="max-w-md w-full mx-auto bg-white rounded-[20px] sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8">
        {registeredSuccess ? (
          /* Tampilan Berhasil Kirim Verifikasi Email */
          <div className="text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-[20px] bg-blue-50 border border-blue-200 text-[#3D77EE] flex items-center justify-center mx-auto shadow-sm shadow-blue-500/10">
              <Mail className="w-8 h-8" />
            </div>

            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${deliveredViaResend ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"} text-[11px] font-bold uppercase tracking-wider border`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{deliveredViaResend ? "Email Verifikasi Terkirim" : "Pendaftaran Berhasil Diproses"}</span>
            </div>

            <h2 className="text-xl font-extrabold text-[#111827]">
              {deliveredViaResend ? "Cek Kotak Masuk Email Anda!" : "Aktivasi Akun Tapak. Anda"}
            </h2>

            <p className="text-xs text-[#687280] leading-relaxed">
              {deliveredViaResend ? (
                <>
                  Kami telah mengirimkan tautan verifikasi akun ke alamat:
                  <br />
                  <strong className="text-[#111827] text-sm">{registeredEmail}</strong>
                </>
              ) : (
                <>
                  Pendaftaran akun untuk <strong className="text-[#111827]">{registeredEmail}</strong> telah dicatat ke sistem.
                </>
              )}
            </p>

            <div className="p-3.5 rounded-[12px] bg-slate-50 border border-slate-200 text-left text-xs text-[#4B5563] space-y-1.5">
              <p className="font-semibold text-[#111827]">Langkah Selanjutnya:</p>
              <ol className="list-decimal list-inside space-y-1 text-[11px]">
                <li>{deliveredViaResend ? "Buka kotak masuk email Anda (Gmail/Outlook/Yahoo)." : "Gunakan kode atau tautan aktivasi di bawah."}</li>
                <li>{deliveredViaResend ? "Salin kode 6 digit dari email lalu masukkan di kolom verifikasi di bawah." : "Masukkan kode 6 digit atau klik link aktivasi di bawah."}</li>
                <li>Setelah terverifikasi, Anda dapat langsung masuk dan mengelola properti.</li>
              </ol>
            </div>

            <VerifyOtpBox email={registeredEmail} redirectOnVerify />

            {sandboxNotice && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-[10px] border border-amber-200 text-left">
                ℹ️ {sandboxNotice}
              </p>
            )}

            {devVerificationLink && (
              <div className="p-3.5 rounded-[12px] bg-blue-50 border border-blue-200 text-left">
                <span className="text-[11px] font-bold text-[#3D77EE] block mb-1">
                  🔗 Tautan Verifikasi Cepat (Pengujian Dev):
                </span>
                <a
                  href={devVerificationLink}
                  className="text-xs text-[#1E3A8A] font-bold underline hover:text-[#3D77EE] flex items-center gap-1.5 break-all"
                >
                  <span>Klik untuk Verifikasi Akun Sekarang</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            )}

            <div className="pt-3">
              <Link
                to={loginHref}
                className="w-full py-3 px-4 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs sm:text-sm rounded-[10px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Masuk ke Akun Saya</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* Form Pendaftaran */
          <>
            <div className="text-center mb-6">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                Buat Akun Tapak.
              </h1>
              <p className="text-xs text-[#687280] mt-1.5 leading-relaxed">
                Daftar sekarang untuk menghubungi agen, menjadwalkan survey, dan menikmati sewa hunian transparan.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-[12px] bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    name="tapak_reg_name"
                    autoComplete="off"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    required
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Alamat Email (Untuk Verifikasi)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    name="tapak_reg_email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="nama@domain.com"
                    required
                    className={`w-full pl-10 pr-4 py-2 bg-slate-50 border rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:ring-1 transition-all ${
                      showEmailError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                        : "border-[#E2E8F0] focus:border-[#3D77EE] focus:ring-[#3D77EE]"
                    }`}
                  />
                </div>
                {showEmailError && emailCheck.error && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">{emailCheck.error}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Nomor WhatsApp / HP
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    name="tapak_reg_phone"
                    autoComplete="off"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => setPhoneTouched(true)}
                    placeholder="Contoh: 081277889900"
                    required
                    className={`w-full pl-10 pr-4 py-2 bg-slate-50 border rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:ring-1 transition-all ${
                      showPhoneError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                        : "border-[#E2E8F0] focus:border-[#3D77EE] focus:ring-[#3D77EE]"
                    }`}
                  />
                </div>
                {showPhoneError && phoneCheck.error && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">{phoneCheck.error}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Kata Sandi (Min. 8 Karakter)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="tapak_reg_password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter..."
                    required
                    className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1.5 rounded-md cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 text-[#3D77EE]" />
                    ) : (
                      <Eye className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                </div>
                <PasswordStrengthMeter password={password} email={email} name={name} />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="tapak_reg_confirm_password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi..."
                    required
                    className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1.5 rounded-md cursor-pointer"
                    aria-label="Toggle confirm password"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4 text-[#3D77EE]" />
                    ) : (
                      <Eye className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">
                  Bahasa Default Akun
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as "" | "ID" | "KOR" | "ENG")}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                >
                  <option value="">Ikuti Default Platform</option>
                  <option value="ID">Indonesia (ID)</option>
                  <option value="KOR">한국어 (KOR)</option>
                  <option value="ENG">English (ENG)</option>
                </select>
              </div>

              <div className="flex items-start pt-1">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-4 h-4 rounded text-[#3D77EE] border-[#E2E8F0] focus:ring-[#3D77EE] mt-0.5 cursor-pointer"
                />
                <label
                  htmlFor="agree-terms"
                  className="ml-2 text-xs text-[#687280] leading-relaxed cursor-pointer"
                >
                  Saya menyetujui{" "}
                  <span className="text-[#3D77EE] font-semibold">Ketentuan Layanan</span> &{" "}
                  <span className="text-[#3D77EE] font-semibold">Kebijakan Privasi</span> Tapak.
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs sm:text-sm rounded-[10px] shadow-sm shadow-blue-500/20 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-3 disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-[1.5px] border-white/30 border-t-white animate-spin" />
                    <span>Memproses...</span>
                  </div>
                ) : (
                  <>
                    <span>Daftar & Kirim Email Verifikasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-[#687280]">
                Sudah memiliki akun?{" "}
                <Link
                  to={loginHref}
                  className="font-bold text-[#3D77EE] hover:text-[#2B55AB]"
                >
                  Masuk Sekarang
                </Link>
              </p>
            </div>
          </>
        )}
      </div>

      {/* Footer Assurance */}
      <div className="max-w-md w-full mx-auto text-center pt-6">
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#687280]">
          <ShieldCheck className="w-4 h-4 text-[#3D77EE]" />
          <span>Verifikasi Identitas & Transparansi Properti Terjamin</span>
        </div>
      </div>
    </div>
  );
}
