import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { verifyEmailCodeApi } from "@/lib/auth-api";

interface VerifyOtpBoxProps {
  email: string;
  redirectOnVerify?: boolean;
  onVerified?: (verifiedEmail: string) => void;
}

export default function VerifyOtpBox({ email, redirectOnVerify = false, onVerified }: VerifyOtpBoxProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleVerify = async () => {
    const clean = code.replace(/\D/g, "").slice(0, 6);
    if (clean.length !== 6) return setErrorMsg("Masukkan 6 digit angka kode verifikasi.");
    setLoading(true);
    setErrorMsg(null);
    try {
      await verifyEmailCodeApi(email, clean);
      setDone(true);
      onVerified?.(email);
      if (redirectOnVerify) navigate(`/login?verified=true&email=${encodeURIComponent(email)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memverifikasi kode.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="p-3 rounded-[10px] bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Email berhasil diverifikasi! Silakan masuk ke akun Anda.</span>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-[12px] bg-[#F3F6FB] border border-[#E2E8F0] text-left space-y-2">
      <label className="text-[11px] font-bold text-[#111827] block">Masukkan Kode Verifikasi 6 Digit</label>
      <div className="flex gap-2">
        <input type="text" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="w-36 px-3 py-2 rounded-[10px] border border-[#E2E8F0] bg-white text-sm font-mono font-bold tracking-widest text-center text-[#111827] outline-none focus:border-[#3D77EE]" />
        <button type="button" disabled={loading || code.length !== 6} onClick={handleVerify} className="flex-1 px-3 py-2 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50">
          {loading ? "Memeriksa..." : "Verifikasi Kode"}
        </button>
      </div>
      {errorMsg && <p className="text-[11px] font-semibold text-red-600">{errorMsg}</p>}
    </div>
  );
}
