import { useState, useEffect, useRef, Suspense } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  X,
  KeyRound,
  Send,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import LanguageToggle from "@/components/layout/LanguageToggle";
import SocialLoginButtons, { SocialProvider } from "@/components/auth/SocialLoginButtons";
import VerifyOtpBox from "@/components/auth/VerifyOtpBox";

function LoginFormContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const { login } = useAuth();
  const redirectParam = searchParams.get("redirect") || "";

  const [email, setEmail] = useState(() => searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);
  const socialTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<{
    loading: boolean;
    message?: string;
    devLink?: string;
  }>({ loading: false });
  // Inisialisasi Pesan dari Parameter URL tanpa efek samping
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    const error = searchParams.get("error");
    if (!error) return null;
    if (error === "access_denied") return "Akses dibatalkan oleh pengguna.";
    if (error === "invalid_token") return "Tautan verifikasi tidak valid atau telah kedaluwarsa.";
    if (error === "token_expired") return "Masa berlaku tautan verifikasi telah habis.";
    if (error === "invalid_state") return "Sesi keamanan login tidak valid atau kedaluwarsa. Silakan coba lagi.";
    if (error === "token_failed") return "Gagal menukar token otorisasi dengan penyedia akun. Silakan coba lagi.";
    if (error === "kakao_not_configured") return "Login KakaoTalk belum dikonfigurasi pada server.";
    if (error === "kakao_auth_failed") return "Gagal masuk menggunakan akun KakaoTalk. Silakan coba lagi.";
    if (error === "google_auth_failed") return "Gagal masuk menggunakan akun Google. Silakan coba lagi.";
    return `Terjadi kesalahan otorisasi (${error}). Silakan coba lagi.`;
  });

  const [verifiedNotice, setVerifiedNotice] = useState<string | null>(() => {
    const reset = searchParams.get("reset");
    const verified = searchParams.get("verified");
    if (reset === "success") return "Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru.";
    if (verified === "true") return "Alamat email Anda berhasil diverifikasi! Silakan masuk ke akun Tapak. Anda.";
    return null;
  });
  const successMessage = verifiedNotice;

  // Forgot Password Modal States
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotDevLink, setForgotDevLink] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);
  const [forgotDeliveredViaResend, setForgotDeliveredViaResend] = useState(true);
  const [forgotNotRegistered, setForgotNotRegistered] = useState(false);

  const redirectUrl = searchParams.get("redirect") || "/owner/dashboard";

  useEffect(() => {
    const resetOAuthLoading = () => {
      if (socialTimeoutRef.current) {
        clearTimeout(socialTimeoutRef.current);
        socialTimeoutRef.current = null;
      }
      setSocialLoading(null);
    };

    const handlePageShow = () => {
      resetOAuthLoading();
      setIsLoading(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        resetOAuthLoading();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("focus", resetOAuthLoading);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("focus", resetOAuthLoading);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (socialTimeoutRef.current) {
        clearTimeout(socialTimeoutRef.current);
        socialTimeoutRef.current = null;
      }
    };
  }, []);

  // Alur Login Akun OAuth (Google & KakaoTalk)
  const handleSocialLogin = (provider: SocialProvider) => {
    if (socialTimeoutRef.current) {
      clearTimeout(socialTimeoutRef.current);
    }
    setSocialLoading(provider);
    socialTimeoutRef.current = setTimeout(() => {
      setSocialLoading(null);
      socialTimeoutRef.current = null;
    }, 10000);
    window.location.href = provider === "kakao" ? "/api/auth/kakao" : "/api/auth/google";
  };

  const resolvePostLoginDestination = (userData: any): string => {
    if (redirectParam && redirectParam.trim() !== "") {
      return redirectParam;
    }
    const role = userData?.role;
    if (role === "SUPER_ADMIN" || role === "ADMIN") {
      return "/admin";
    }
    if (userData?.hasActiveSubscription) {
      return "/owner/dashboard";
    }
    // Jika belum memiliki paket, jangan masuk ke /owner tapi tetap di website publik
    return "/";
  };

  // Alur Login Form Email & Sandi
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setUnverifiedEmail(null);
    setResendState({ loading: false });
    setIsLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      setIsLoading(false);
      setErrorMessage("Email dan kata sandi wajib diisi.");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        login(data.user, rememberDevice);
        const destination = resolvePostLoginDestination(data.user);
        setTimeout(() => {
          navigate(destination);
        }, 300);
        return;
      } else {
        setIsLoading(false);
        if (data.needsVerification || res.status === 403) {
          setUnverifiedEmail(cleanEmail);
        }
        setErrorMessage(data.error || "Login gagal. Silakan periksa kembali data Anda.");
        return;
      }
    } catch {
      setIsLoading(false);
      setErrorMessage("Tidak dapat terhubung ke server autentikasi. Silakan coba lagi.");
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setResendState({ loading: true });
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: unverifiedEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResendState({ loading: false, message: data.error || "Gagal mengirim ulang verifikasi." });
        return;
      }
      setResendState({
        loading: false,
        message:
          data.notice ||
          `Tautan verifikasi baru telah dikirim ke ${data.email}. Silakan cek kotak masuk Anda.`,
        devLink: data.verificationLink,
      });
    } catch {
      setResendState({ loading: false, message: "Gagal terhubung ke server." });
    }
  };

  // Handle Forgot Password Request with Resend
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotNotRegistered(false);
    setForgotSuccess(null);
    setForgotDevLink(null);
    setForgotNotice(null);
    setForgotDeliveredViaResend(true);
    setIsForgotLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 404 || data.notRegistered) {
          setForgotNotRegistered(true);
        }
        setForgotError(data.error || "Gagal memproses permintaan reset kata sandi.");
        setIsForgotLoading(false);
        return;
      }

      setForgotDeliveredViaResend(Boolean(data.deliveredViaResend));
      setForgotSuccess(
        data.deliveredViaResend
          ? `Tautan reset kata sandi telah dikirim ke ${data.email} melalui email.`
          : `Permintaan reset kata sandi telah diproses untuk ${data.email}.`
      );
      if (data.notice) {
        setForgotNotice(data.notice);
      }
      if (data.resetLink) {
        setForgotDevLink(data.resetLink);
      }
      setIsForgotLoading(false);
    } catch {
      setForgotError("Terjadi kesalahan koneksi. Silakan periksa jaringan Anda.");
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header with Language Switcher */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pb-6">
        <Link to="/" className="flex items-center gap-1 group">
          <span
            translate="no"
            className="notranslate brand-wordmark text-2xl font-black tracking-tight text-[#111827]"
          >
            Tapak<span className="text-[#3D77EE]">.</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link
            to="/"
            className="text-xs font-semibold text-[#687280] hover:text-[#3D77EE] transition-colors"
          >
            {t("btn.back_to_web", "← Kembali ke Web")}
          </Link>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="max-w-md w-full mx-auto bg-white rounded-[20px] sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            {t("login.title", "Masuk")}
          </h1>
        </div>

        {/* Notifikasi khusus saat pengguna diarahkan dari pemilihan paket */}
        {redirectUrl.includes("/pembayaran") && (
          <div className="mb-5 p-3.5 rounded-[12px] bg-blue-50 border border-blue-200 text-xs text-[#111827] flex items-start gap-2.5 animate-in fade-in shadow-2xs">
            <ShieldCheck className="w-4 h-4 text-[#3D77EE] shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-[#3D77EE] block mb-0.5">Konfirmasi Akun Diperlukan</strong>
              <span className="text-[#4B5563] leading-relaxed">
                Silakan masuk atau daftarkan akun Anda terlebih dahulu agar transaksi pembayaran dan kuota iklan properti terverifikasi resmi pada akun Anda.
              </span>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-[12px] bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 rounded-[12px] bg-red-50 border border-red-200 text-xs text-red-700 space-y-2 animate-in fade-in">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            {unverifiedEmail && (
              <div className="space-y-2.5 pt-1">
                <VerifyOtpBox
                  email={unverifiedEmail}
                  onVerified={(verifiedEmail) => {
                    setUnverifiedEmail(null);
                    setErrorMessage(null);
                    setEmail(verifiedEmail);
                    setVerifiedNotice(
                      `Email ${verifiedEmail} berhasil diverifikasi! Silakan masuk ke akun Anda.`
                    );
                  }}
                />
                <div className="space-y-1">
                  <button
                    type="button"
                    disabled={resendState.loading}
                    onClick={handleResendVerification}
                    className="text-[11px] font-bold text-[#3D77EE] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {resendState.loading ? "Mengirim..." : "Kirim ulang kode & email verifikasi"}
                  </button>
                  {resendState.message && (
                    <p className="text-[11px] text-[#374151]">{resendState.message}</p>
                  )}
                  {resendState.devLink && (
                    <a
                      href={resendState.devLink}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E3A8A] underline"
                    >
                      <span>Klik untuk Verifikasi Akun Sekarang</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 1. Tombol Masuk dengan Google & KakaoTalk */}
        <SocialLoginButtons
          loadingProvider={socialLoading}
          disabled={isLoading}
          onSelectProvider={handleSocialLogin}
        />

        <div className="relative flex items-center justify-center mb-6">
          <div className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider absolute">
            {t("login.or_email", "atau gunakan email")}
          </span>
        </div>

        {/* Login Form dengan Proteksi Anti-Simpan Riwayat Sandi */}
        <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">
              {t("login.email_label", "Alamat Email")}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                name="tapak_auth_email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@domain.com"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#111827]">
                {t("login.password_label", "Kata Sandi")}
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotError(null);
                  setForgotSuccess(null);
                  setForgotDevLink(null);
                  setForgotModalOpen(true);
                }}
                className="text-[11px] font-semibold text-[#3D77EE] hover:text-[#2B55AB] cursor-pointer"
              >
                {t("login.forgot_password", "Lupa sandi?")}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                name="tapak_auth_password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi..."
                required
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowPassword((prev) => !prev);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-200/50 cursor-pointer transition-colors"
                aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                title={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4 text-[#3D77EE]" />
                ) : (
                  <Eye className="w-4 h-4 text-slate-500" />
                )}
              </button>
            </div>
          </div>

          {/* Pengingat Perangkat: Remember this device */}
          <div className="flex items-center pt-1">
            <input
              id="remember-device"
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="w-4 h-4 rounded text-[#3D77EE] border-[#E2E8F0] focus:ring-[#3D77EE] cursor-pointer"
            />
            <label
              htmlFor="remember-device"
              className="ml-2 text-xs text-[#687280] select-none cursor-pointer"
            >
              {t("login.remember_device", "Ingat perangkat ini (Remember this device)")}
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading || socialLoading !== null}
            className="w-full py-3 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs sm:text-sm rounded-[10px] shadow-sm shadow-blue-500/20 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border-[1.5px] border-white/30 border-t-white animate-spin" />
                <span>Memproses...</span>
              </div>
            ) : (
              <>
                <span>{t("login.submit_btn", "Masuk")}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Link Pendaftaran Akun Baru & Paket Iklan */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-2 text-center">
          <p className="text-xs text-[#687280]">
            Belum memiliki akun Tapak.?{" "}
            <Link
              to={redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : "/register"}
              className="font-bold text-[#3D77EE] hover:text-[#2B55AB]"
            >
              Daftar Akun Baru
            </Link>
          </p>
          <p className="text-xs text-[#687280]">
            {t("login.not_registered", "Pemilik properti ingin pasang iklan?")}{" "}
            <Link
              to="/paket-iklan"
              className="font-semibold text-slate-700 hover:text-[#3D77EE]"
            >
              {t("login.see_pricing", "Lihat Paket Iklan")}
            </Link>
          </p>
        </div>
      </div>

      {/* Modal Lupa Kata Sandi */}
      {forgotModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[20px] sm:rounded-[24px] border border-[#E2E8F0] shadow-xl p-6 relative">
            <button
              type="button"
              onClick={() => setForgotModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-3 text-[#3D77EE]">
              <div className="w-10 h-10 rounded-[12px] bg-blue-50 border border-blue-100 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#111827]">
                  Lupa Kata Sandi
                </h3>
                <span className="text-[11px] text-slate-500">
                  Pemulihan Akses Studio Pemilik
                </span>
              </div>
            </div>

            <p className="text-xs text-[#687280] leading-relaxed mb-4">
              Masukkan email mitra yang terdaftar. Kami akan mengirimkan tautan reset kata sandi ke kotak masuk Anda via layanan <strong>Resend</strong>.
            </p>

            {forgotError && (
              <div className="mb-4 p-3.5 rounded-[12px] bg-red-50 border border-red-200 text-xs text-red-700 flex flex-col gap-2.5 animate-in fade-in">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{forgotError}</span>
                </div>
                {forgotNotRegistered && (
                  <div className="pt-1 border-t border-red-200/60">
                    <Link
                      to={`/register?email=${encodeURIComponent(forgotEmail)}`}
                      onClick={() => setForgotModalOpen(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white border border-red-200 text-[#3D77EE] font-bold text-xs hover:bg-blue-50 transition-colors shadow-2xs cursor-pointer"
                    >
                      <span>Daftar Akun Baru Sekarang</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {forgotSuccess ? (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-[12px] ${
                    forgotDeliveredViaResend
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border border-amber-200 text-amber-800"
                  } text-xs space-y-2`}
                >
                  <div
                    className={`flex items-center gap-2 font-bold ${
                      forgotDeliveredViaResend ? "text-emerald-900" : "text-amber-900"
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        forgotDeliveredViaResend ? "text-emerald-600" : "text-amber-600"
                      } shrink-0`}
                    />
                    <span>
                      {forgotDeliveredViaResend
                        ? "Email Berhasil Terkirim!"
                        : "Permintaan Reset Diproses"}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] ${
                      forgotDeliveredViaResend ? "text-emerald-700" : "text-amber-700"
                    } leading-relaxed`}
                  >
                    {forgotSuccess}
                  </p>
                </div>

                {forgotNotice && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-[10px] border border-amber-200 text-left">
                    ℹ️ {forgotNotice}
                  </p>
                )}

                {forgotDevLink && (
                  <div className="p-3 rounded-[10px] bg-blue-50 border border-blue-100 text-xs">
                    <span className="text-[11px] font-bold text-[#3D77EE] block mb-1">
                      🔗 Tautan Pengujian Langsung (Localhost Dev):
                    </span>
                    <a
                      href={forgotDevLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#1E3A8A] font-semibold underline hover:text-[#3D77EE] flex items-center gap-1 break-all"
                    >
                      <span>Buka Form Reset Kata Sandi Baru</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}

                <Link
                  to={`/reset-password?email=${encodeURIComponent(forgotEmail)}`}
                  onClick={() => setForgotModalOpen(false)}
                  className="w-full py-2.5 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs rounded-[10px] transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Masukkan Kode 6 Digit &amp; Buat Sandi Baru</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={() => setForgotModalOpen(false)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-[#111827] font-bold text-xs rounded-[10px] transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#111827] mb-1.5">
                    Alamat Email Terdaftar
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Contoh: admin@admin.com"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[10px] text-xs sm:text-sm font-medium text-[#111827] focus:outline-none focus:bg-white focus:border-[#3D77EE] focus:ring-1 focus:ring-[#3D77EE] transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="flex-1 py-2.5 border border-[#E2E8F0] hover:bg-slate-50 text-[#687280] font-semibold text-xs rounded-[10px] transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isForgotLoading}
                    className="flex-1 py-2.5 bg-[#3D77EE] hover:bg-[#2B55AB] text-white font-bold text-xs rounded-[10px] shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isForgotLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-3.5 h-3.5 rounded-full border-[1.5px] border-white/30 border-t-white animate-spin" />
                        <span>Memproses...</span>
                      </div>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim Tautan</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer Security Assurance */}
      <div className="max-w-md w-full mx-auto text-center pt-6">
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#687280]">
          <ShieldCheck className="w-4 h-4 text-[#3D77EE]" />
          <span>{t("login.security_note", "Keamanan Data & Privasi Terproteksi Enkripsi SSL 256-bit")}</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F3F6FB] flex items-center justify-center text-xs text-slate-400">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
