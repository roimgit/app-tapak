const PRICE_PRESETS = [
  { label: "< Rp 5 Jt", min: "", max: "5000000" },
  { label: "Rp 5–25 Jt", min: "5000000", max: "25000000" },
  { label: "Rp 25–100 Jt", min: "25000000", max: "100000000" },
  { label: "> Rp 1 M", min: "1000000000", max: "" },
] as const;

interface MarketplacePriceFilterProps {
  minPrice: string;
  maxPrice: string;
  priceRangeError: string | null;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  onSelectRange: (min: string, max: string) => void;
}

export default function MarketplacePriceFilter({
  minPrice,
  maxPrice,
  priceRangeError,
  onMinChange,
  onMaxChange,
  onSelectRange,
}: MarketplacePriceFilterProps) {
  return (
    <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0]">
      <label className="block text-xs font-bold text-[#111827]">Rentang Harga (Rp)</label>
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          inputMode="numeric"
          value={minPrice}
          onChange={(e) => onMinChange(e.target.value)}
          placeholder="Minimum"
          aria-label="Harga minimum"
          className="w-full px-3 py-2 text-xs text-[#111827] bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:bg-white focus:border-[#3D77EE]"
        />
        <input
          type="text"
          inputMode="numeric"
          value={maxPrice}
          onChange={(e) => onMaxChange(e.target.value)}
          placeholder="Maksimum"
          aria-label="Harga maksimum"
          className="w-full px-3 py-2 text-xs text-[#111827] bg-[#F3F6FB] border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:bg-white focus:border-[#3D77EE]"
        />
      </div>
      {priceRangeError && (
        <p role="alert" className="text-[11px] font-medium text-red-600 leading-snug">
          {priceRangeError}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {PRICE_PRESETS.map((preset) => {
          const active = minPrice === preset.min && maxPrice === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onSelectRange(active ? "" : preset.min, active ? "" : preset.max)
              }
              className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[#3D77EE] text-white border-[#3D77EE]"
                  : "bg-[#F3F6FB] text-[#687280] border-[#E2E8F0] hover:border-[#3D77EE] hover:text-[#111827]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
