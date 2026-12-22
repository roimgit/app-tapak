import { Search, Map } from "lucide-react";
import { Link } from "react-router-dom";

const TRANSACTION_TABS = [
  { value: "", label: "Semua" },
  { value: "DISEWAKAN", label: "Disewakan" },
  { value: "DIJUAL", label: "Dijual" },
] as const;

const PROPERTY_CATEGORIES = [
  "Apartemen",
  "Rumah",
  "Kost",
  "Vila",
  "Ruko",
  "Kantor",
  "Gudang",
  "Tanah",
] as const;

interface MarketplaceHeaderProps {
  query: string;
  transactionType: string;
  selectedType: string;
  categoryCounts: Record<string, number>;
  onQueryChange: (value: string) => void;
  onTransactionTypeChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
}

export default function MarketplaceHeader({
  query,
  transactionType,
  selectedType,
  categoryCounts,
  onQueryChange,
  onTransactionTypeChange,
  onCategoryChange,
}: MarketplaceHeaderProps) {
  return (
    <section className="bg-white border-b border-[#E2E8F0]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-[#3D77EE] border border-blue-100">
              Marketplace Tapak.
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              Katalog Properti Terkurasi
            </h1>
            <p className="text-sm text-[#687280]">
              Filter unit properti terverifikasi, lalu klik tombol Explore untuk meninjau lokasi langsung di peta interaktif.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] text-xs font-bold text-[#3D77EE] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors shrink-0 self-start md:self-auto"
          >
            <Map className="w-4 h-4" />
            <span>Buka Peta Explore</span>
          </Link>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#687280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Cari nama properti, kecamatan, atau kota..."
              className="w-full pl-10 pr-4 py-2.5 text-sm text-[#111827] placeholder:text-[#687280] bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:bg-white focus:border-[#3D77EE] transition-colors"
            />
          </div>
          <div className="inline-flex items-center p-1 bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px] self-start md:self-auto">
            {TRANSACTION_TABS.map((tab) => {
              const active = transactionType === tab.value;
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  onClick={() => onTransactionTypeChange(tab.value)}
                  className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                    active ? "bg-[#3D77EE] text-white" : "text-[#687280] hover:text-[#111827]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
              !selectedType
                ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                : "bg-white text-[#687280] border-[#E2E8F0] hover:border-[#3D77EE] hover:text-[#111827]"
            }`}
          >
            Semua Kategori
          </button>
          {PROPERTY_CATEGORIES.map((cat) => {
            const active = selectedType === cat;
            const count = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(active ? "" : cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                    : "bg-white text-[#687280] border-[#E2E8F0] hover:border-[#3D77EE] hover:text-[#111827]"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-[6px] ${
                    active ? "bg-white/20 text-white" : "bg-[#F3F6FB] text-[#687280]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
