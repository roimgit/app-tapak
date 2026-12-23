import { useState } from "react";
import { Globe, Save, CheckCircle2, AlertCircle } from "lucide-react";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import type { Language } from "@/context/LanguageContext";

const OPTIONS: Array<{ value: Language; label: string }> = [
  { value: "ID", label: "Bahasa Indonesia (ID)" },
  { value: "KOR", label: "한국어 / Korea (KOR)" },
  { value: "ENG", label: "English (ENG)" },
];

export default function DefaultLanguageCard() {
  const { settings, updateSettings } = useSiteSettings();
  const [draft, setDraft] = useState<Language | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const selected = draft ?? settings.defaultLanguage ?? "ID";

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const ok = await updateSettings({ defaultLanguage: selected });
    setSaving(false);
    if (ok) setDraft(null);
    setFeedback(
      ok
        ? { ok: true, text: `Bahasa default platform diatur ke ${selected}.` }
        : { ok: false, text: "Gagal menyimpan bahasa default." }
    );
  };

  return (
    <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="p-2 rounded-[10px] bg-blue-50 text-[#3D77EE]"><Globe className="w-4 h-4" /></span>
        <div>
          <h2 className="text-base font-extrabold text-[#111827]">Bahasa Default Platform</h2>
          <p className="text-xs text-[#687280]">Diterapkan otomatis saat pengguna masuk jika belum memilih bahasa akun.</p>
        </div>
      </div>
      {feedback && (
        <div className={`p-3 rounded-[10px] border text-xs font-semibold flex items-center gap-2 ${feedback.ok ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-red-700"}`}>
          {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        <select value={selected} onChange={(e) => setDraft(e.target.value as Language)} className="flex-1 px-3.5 py-2.5 rounded-[10px] bg-slate-50 border border-[#E2E8F0] text-xs sm:text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#3D77EE]">
          {OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
        </select>
        <button type="button" onClick={handleSave} disabled={saving} className="px-5 py-2.5 rounded-[10px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50">
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Menyimpan..." : "Simpan Bahasa"}</span>
        </button>
      </div>
    </div>
  );
}
