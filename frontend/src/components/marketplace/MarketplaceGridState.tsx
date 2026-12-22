import { AlertCircle, Building2, RotateCcw } from "lucide-react";

interface MarketplaceGridStateProps {
  mode: "loading" | "empty" | "error";
  errorMessage?: string | null;
  onReset?: () => void;
  onRetry?: () => void;
}

export default function MarketplaceGridState({
  mode,
  errorMessage,
  onReset,
  onRetry,
}: MarketplaceGridStateProps) {
  if (mode === "loading") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="bg-white border border-[#E2E8F0] rounded-[18px] overflow-hidden animate-pulse"
          >
            <div className="aspect-[4/3] bg-slate-200" />
            <div className="p-5 space-y-3">
              <div className="h-3 w-1/2 bg-slate-200 rounded" />
              <div className="h-4 w-5/6 bg-slate-200 rounded" />
              <div className="h-8 w-full bg-slate-100 rounded" />
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="h-9 bg-slate-100 rounded-[10px]" />
                <div className="h-9 bg-slate-200 rounded-[10px]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (mode === "error") {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-[18px] p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-[12px] bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-base font-bold text-[#111827]">Gagal Memuat Katalog Properti</h3>
          <p className="text-xs text-[#687280] leading-relaxed">
            {errorMessage || "Terjadi gangguan koneksi saat mengambil data properti."}
          </p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] text-xs font-bold text-white bg-[#3D77EE] hover:bg-[#2B55AB] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-[18px] p-10 text-center space-y-4">
      <div className="w-12 h-12 rounded-[12px] bg-[#F3F6FB] border border-[#E2E8F0] text-[#3D77EE] flex items-center justify-center mx-auto">
        <Building2 className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-base font-bold text-[#111827]">
          Belum Ada Properti yang Sesuai Filter
        </h3>
        <p className="text-xs text-[#687280] leading-relaxed">
          Ubah kata kunci, kategori, atau rentang harga untuk menemukan unit properti lainnya di Tapak.
        </p>
      </div>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] text-xs font-bold text-white bg-[#3D77EE] hover:bg-[#2B55AB] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Filter</span>
        </button>
      )}
    </div>
  );
}
