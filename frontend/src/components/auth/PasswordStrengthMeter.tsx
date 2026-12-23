import { Check, Circle } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/auth-validation";

interface PasswordStrengthMeterProps {
  password: string;
  email?: string;
  name?: string;
}

const BAR_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[#E2E8F0]",
  1: "bg-[#EF4444]",
  2: "bg-[#F59E0B]",
  3: "bg-[#3D77EE]",
  4: "bg-[#10B981]",
};

const TEXT_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "text-[#687280]",
  1: "text-[#EF4444]",
  2: "text-[#F59E0B]",
  3: "text-[#3D77EE]",
  4: "text-[#10B981]",
};

export default function PasswordStrengthMeter({ password, email, name }: PasswordStrengthMeterProps) {
  const result = evaluatePasswordStrength(password, { email, name });
  const rules = [
    { ok: result.checks.minLength, label: "Minimal 8 karakter" },
    { ok: result.checks.hasUpper && result.checks.hasLower, label: "Huruf besar (A–Z) & kecil (a–z)" },
    { ok: result.checks.hasNumber, label: "Angka (0–9)" },
    { ok: result.checks.hasSymbol, label: "Simbol (!@#$%&*)" },
    { ok: result.checks.notCommon, label: "Hindari nama, email, atau pola umum" },
  ];

  return (
    <div className="mt-2 p-3 rounded-[10px] bg-[#F3F6FB] border border-[#E2E8F0] space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-[#687280]">Kekuatan Kata Sandi</span>
        <span className={`font-bold ${TEXT_COLORS[result.score]}`}>{result.level}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((seg) => (
          <div key={seg} className={`h-1.5 rounded-full transition-colors ${result.score >= seg ? BAR_COLORS[result.score] : "bg-[#E2E8F0]"}`} />
        ))}
      </div>
      <p className="text-[11px] font-semibold text-[#111827] pt-0.5">Panduan kata sandi kuat:</p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
        {rules.map((r) => (
          <li key={r.label} className={`flex items-center gap-1.5 ${r.ok ? "text-[#10B981] font-semibold" : "text-[#687280]"}`}>
            {r.ok ? <Check className="w-3 h-3 shrink-0" /> : <Circle className="w-2.5 h-2.5 shrink-0 opacity-50" />}
            <span>{r.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
