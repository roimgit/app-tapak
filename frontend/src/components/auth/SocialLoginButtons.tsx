import { useLanguage } from "@/context/LanguageContext";

export type SocialProvider = "google" | "kakao";

interface SocialLoginButtonsProps {
  loadingProvider: SocialProvider | null;
  disabled?: boolean;
  onSelectProvider: (provider: SocialProvider) => void;
}

export default function SocialLoginButtons({
  loadingProvider,
  disabled = false,
  onSelectProvider,
}: SocialLoginButtonsProps) {
  const { t } = useLanguage();
  const isBusy = disabled || loadingProvider !== null;

  return (
    <div className="space-y-2.5 mb-6">
      <button
        type="button"
        onClick={() => onSelectProvider("google")}
        disabled={isBusy}
        className="w-full py-2.5 px-4 rounded-[10px] bg-white hover:bg-slate-50 border border-[#E2E8F0] hover:border-slate-300 text-[#111827] flex items-center justify-center gap-3 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.98 0 12s.45 3.84 1.25 5.42l4.03-3.15z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
        </svg>
        <span>
          {loadingProvider === "google"
            ? "Menghubungkan ke Google..."
            : t("login.with_google", "Lanjutkan dengan Akun Google")}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onSelectProvider("kakao")}
        disabled={isBusy}
        className="w-full py-2.5 px-4 rounded-[10px] bg-[#FEE500] hover:bg-[#FADA0A] border border-[#E5CF00] text-[#191919] flex items-center justify-center gap-3 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#191919"
            d="M12 3C6.48 3 2 6.48 2 10.77c0 2.75 1.83 5.17 4.59 6.54l-1.17 4.29c-.1.36.31.65.62.44l5.02-3.36c.31.03.62.05.94.05 5.52 0 10-3.48 10-7.96C22 6.48 17.52 3 12 3z"
          />
        </svg>
        <span>
          {loadingProvider === "kakao"
            ? "Menghubungkan ke KakaoTalk..."
            : t("login.with_kakao", "Lanjutkan dengan KakaoTalk")}
        </span>
      </button>
    </div>
  );
}
