import { ArrowUpDown, SlidersHorizontal, X } from "lucide-react";
import { MarketplaceFilters, MarketplaceSort } from "@/hooks/useMarketplaceListings";
import { formatRupiah } from "@/lib/utils";
import { formatTierLabel } from "@/lib/marketplace-utils";

interface MarketplaceToolbarProps {
  totalResults: number;
  filters: MarketplaceFilters;
  sort: MarketplaceSort;
  activeFilterCount: number;
  onSortChange: (value: MarketplaceSort) => void;
  onClearFilter: <K extends keyof MarketplaceFilters>(
    key: K,
    value: MarketplaceFilters[K]
  ) => void;
  onResetAll: () => void;
  onOpenMobileFilter: () => void;
}

export default function MarketplaceToolbar({
  totalResults,
  filters,
  sort,
  activeFilterCount,
  onSortChange,
  onClearFilter,
  onResetAll,
  onOpenMobileFilter,
}: MarketplaceToolbarProps) {
  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filters.q.trim()) {
    chips.push({ key: "q", label: `Cari: "${filters.q.trim()}"`, onRemove: () => onClearFilter("q", "") });
  }
  if (filters.transaction_type) {
    chips.push({
      key: "tx",
      label: filters.transaction_type === "DIJUAL" ? "Dijual" : "Disewakan",
      onRemove: () => onClearFilter("transaction_type", ""),
    });
  }
  if (filters.type) {
    chips.push({ key: "type", label: filters.type, onRemove: () => onClearFilter("type", "") });
  }
  if (filters.city) {
    chips.push({ key: "city", label: filters.city, onRemove: () => onClearFilter("city", "") });
  }
  if (filters.tier) {
    chips.push({
      key: "tier",
      label: formatTierLabel(filters.tier),
      onRemove: () => onClearFilter("tier", ""),
    });
  }
  if (filters.bedrooms > 0) {
    chips.push({
      key: "bed",
      label: `${filters.bedrooms}+ KT`,
      onRemove: () => onClearFilter("bedrooms", 0),
    });
  }
  const minPriceVal = Number(filters.min_price);
  if (filters.min_price && Number.isFinite(minPriceVal) && minPriceVal > 0) {
    chips.push({
      key: "min",
      label: `Min ${formatRupiah(minPriceVal)}`,
      onRemove: () => onClearFilter("min_price", ""),
    });
  }
  const maxPriceVal = Number(filters.max_price);
  if (filters.max_price && Number.isFinite(maxPriceVal) && maxPriceVal > 0) {
    chips.push({
      key: "max",
      label: `Maks ${formatRupiah(maxPriceVal)}`,
      onRemove: () => onClearFilter("max_price", ""),
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-[14px] px-4 py-3">
        <p className="text-xs font-medium text-[#687280]">
          Menampilkan <span className="font-bold text-[#111827]">{totalResults}</span> properti
        </p>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#687280] shrink-0" />
            <select
              aria-label="Urutkan properti"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as MarketplaceSort)}
              className="text-xs font-semibold text-[#111827] bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="terbaru">Terbaru</option>
              <option value="harga_asc">Harga Terendah</option>
              <option value="harga_desc">Harga Tertinggi</option>
              <option value="luas_desc">Luas Terbesar</option>
              <option value="verifikasi">Verifikasi Tertinggi</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenMobileFilter}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#111827] bg-white border border-[#E2E8F0] hover:border-[#3D77EE] rounded-[10px] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#3D77EE]" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] font-bold bg-[#3D77EE] text-white rounded-full leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-xs font-semibold bg-white text-[#111827] border border-[#E2E8F0]"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Hapus filter ${chip.label}`}
                className="text-[#687280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onResetAll}
            className="text-xs font-semibold text-[#3D77EE] hover:text-[#2B55AB] px-1 cursor-pointer"
          >
            Hapus Semua
          </button>
        </div>
      )}
    </div>
  );
}
