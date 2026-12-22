import { RotateCcw, ShieldCheck, X } from "lucide-react";
import { MarketplaceFilters } from "@/hooks/useMarketplaceListings";
import MarketplacePriceFilter from "./MarketplacePriceFilter";

const BEDROOM_OPTIONS = [
  { value: 0, label: "Semua" },
  { value: 1, label: "1+" },
  { value: 2, label: "2+" },
  { value: 3, label: "3+" },
  { value: 4, label: "4+" },
] as const;

const TIER_OPTIONS = [
  { value: "", label: "Semua Tingkat" },
  { value: "GOLD", label: "Verifikasi Gold" },
  { value: "SILVER", label: "Verifikasi Silver" },
  { value: "BRONZE", label: "Verifikasi Bronze" },
] as const;

interface MarketplaceFilterSidebarProps {
  filters: MarketplaceFilters;
  priceRangeError: string | null;
  availableCities: string[];
  hasActiveFilters: boolean;
  onSetFilter: <K extends keyof MarketplaceFilters>(
    key: K,
    value: MarketplaceFilters[K]
  ) => void;
  onSetPriceRange: (min: string, max: string) => void;
  onReset: () => void;
  isDrawer?: boolean;
  onCloseMobile?: () => void;
}

export default function MarketplaceFilterSidebar({
  filters,
  priceRangeError,
  availableCities,
  hasActiveFilters,
  onSetFilter,
  onSetPriceRange,
  onReset,
  isDrawer = false,
  onCloseMobile,
}: MarketplaceFilterSidebarProps) {
  return (
    <div
      className={`bg-white border border-[#E2E8F0] p-5 space-y-5 ${
        isDrawer ? "rounded-[24px]" : "rounded-[18px]"
      }`}
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <h2 className="text-sm font-bold text-[#111827]">Filter Lanjutan</h2>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D77EE] hover:text-[#2B55AB] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup drawer filter"
              className="lg:hidden p-1 rounded-[8px] text-[#687280] hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="mp-city-select" className="block text-xs font-bold text-[#111827]">
          Kota / Kabupaten
        </label>
        <select
          id="mp-city-select"
          value={filters.city}
          onChange={(e) => onSetFilter("city", e.target.value)}
          className="w-full px-3 py-2 text-xs font-medium text-[#111827] bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:bg-white focus:border-[#3D77EE]"
        >
          <option value="">Semua Kota</option>
          {availableCities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      <MarketplacePriceFilter
        minPrice={filters.min_price}
        maxPrice={filters.max_price}
        priceRangeError={priceRangeError}
        onMinChange={(val) => onSetFilter("min_price", val)}
        onMaxChange={(val) => onSetFilter("max_price", val)}
        onSelectRange={onSetPriceRange}
      />

      <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
        <label className="block text-xs font-bold text-[#111827]">Kamar Tidur</label>
        <div className="grid grid-cols-5 gap-1.5">
          {BEDROOM_OPTIONS.map((opt) => {
            const active = filters.bedrooms === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSetFilter("bedrooms", opt.value)}
                className={`py-1.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                    : "bg-[#F3F6FB] text-[#687280] border-[#E2E8F0] hover:border-[#3D77EE] hover:text-[#111827]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
        <label className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#3D77EE]" />
          <span>Tingkat Verifikasi</span>
        </label>
        <div className="space-y-1.5">
          {TIER_OPTIONS.map((opt) => {
            const active = filters.tier === opt.value;
            return (
              <button
                key={opt.value || "all-tier"}
                type="button"
                onClick={() => onSetFilter("tier", opt.value)}
                className={`w-full text-left px-3 py-2 rounded-[10px] text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-blue-50 text-[#3D77EE] border-blue-200"
                    : "bg-white text-[#687280] border-[#E2E8F0] hover:bg-[#F3F6FB] hover:text-[#111827]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
