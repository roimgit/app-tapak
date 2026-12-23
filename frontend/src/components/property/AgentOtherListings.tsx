import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bed, Bath, Maximize2, MapPin, ArrowRight, ShieldCheck, User } from "lucide-react";
import { ListingItem, VerificationTier } from "@/lib/types";
import { fetchListings } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { isPositiveSpecNumber } from "@/lib/listing-specs";
import { slugifyAgent } from "@/lib/agents";
import TapakImage from "@/components/ui/TapakImage";
import VerificationBadge from "@/components/ui/VerificationBadge";

interface AgentOtherListingsProps {
  agentName: string;
  currentListingId: string;
  compact?: boolean;
  onSelectListing?: (listing: ListingItem) => void;
}

const FAVORITE_LIMIT = 5;
const TIER_RANK: Record<VerificationTier, number> = {
  GOLD: 4,
  SILVER: 3,
  BRONZE: 2,
  NONE: 1,
};

function selectFavoriteListings(
  all: ListingItem[],
  agentName: string,
  currentListingId: string
): ListingItem[] {
  const normalizedTarget = agentName.toLowerCase().trim();
  const candidates = all.filter((l) => l.id !== currentListingId);

  return [...candidates]
    .sort((a, b) => {
      const aSameAgent = a.agent_name.toLowerCase().trim() === normalizedTarget ? 1 : 0;
      const bSameAgent = b.agent_name.toLowerCase().trim() === normalizedTarget ? 1 : 0;
      if (aSameAgent !== bSameAgent) return bSameAgent - aSameAgent;
      return (TIER_RANK[b.verification_tier] || 0) - (TIER_RANK[a.verification_tier] || 0);
    })
    .slice(0, FAVORITE_LIMIT);
}

export default function AgentOtherListings({
  agentName,
  currentListingId,
  compact = false,
  onSelectListing,
}: AgentOtherListingsProps) {
  const [favoriteListings, setFavoriteListings] = useState<ListingItem[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${agentName}::${currentListingId}`;
  const isLoading = Boolean(agentName) && loadedKey !== requestKey;

  useEffect(() => {
    if (!agentName) return;
    let cancelled = false;
    fetchListings()
      .then((all) => {
        if (!cancelled) {
          setFavoriteListings(selectFavoriteListings(all, agentName, currentListingId));
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        console.error("Gagal mengambil properti favorit:", err);
        if (!cancelled) setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [agentName, currentListingId, requestKey]);

  if (isLoading) {
    return (
      <div className="py-2 animate-pulse space-y-2">
        <div className="h-4 bg-slate-200 rounded w-1/3" />
        <div className="h-12 bg-slate-100 rounded w-full" />
      </div>
    );
  }

  const agentSlug = slugifyAgent(agentName);

  if (favoriteListings.length === 0) {
    return (
      <div className={compact ? "py-1" : "p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-2xs"}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
            Properti Favorit Lainnya
          </h4>
          <Link
            to={`/agen/${agentSlug}`}
            className="text-[11px] font-bold text-[#3D77EE] hover:underline shrink-0"
          >
            Etalase &rarr;
          </Link>
        </div>
        <p className="text-xs text-[#687280] leading-relaxed">
          Belum ada properti favorit lainnya yang tersedia saat ini.
        </p>
      </div>
    );
  }

  // Tampilan Compact: layout daftar biasa tanpa style card agar hemat ruang
  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
            Properti Favorit ({favoriteListings.length})
          </h4>
          <Link
            to={`/agen/${agentSlug}`}
            target="_blank"
            className="text-[11px] font-semibold text-[#3D77EE] hover:text-[#2B55AB] shrink-0"
          >
            Etalase {agentName} &rarr;
          </Link>
        </div>

        <ul className="divide-y divide-slate-100">
          {favoriteListings.map((item) => {
            const itemUrl = item.slug ? `/property/${item.slug}` : `/explore?id=${item.id}`;
            return (
              <li key={item.id} className="py-2 flex items-center gap-3">
                <div className="w-11 h-11 rounded-[6px] overflow-hidden bg-slate-100 shrink-0">
                  <TapakImage
                    src={item.images?.[0] || ""}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#111827] truncate">{item.title}</p>
                  <div className="flex items-center gap-2 text-[11px] text-[#687280] mt-0.5">
                    <span className="truncate">{item.district}, {item.city}</span>
                    <span>•</span>
                    <span className="font-bold text-[#111827] shrink-0">
                      {formatRupiah(item.price)}
                      {item.transaction_type === "DISEWAKAN" ? "/bln" : ""}
                    </span>
                  </div>
                </div>

                {onSelectListing ? (
                  <button
                    type="button"
                    onClick={() => onSelectListing(item)}
                    className="text-[11px] font-bold text-[#3D77EE] hover:underline shrink-0 cursor-pointer"
                  >
                    Lihat
                  </button>
                ) : (
                  <Link
                    to={itemUrl}
                    target="_blank"
                    className="text-[11px] font-bold text-[#3D77EE] hover:underline shrink-0"
                  >
                    Buka
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // Tampilan Halaman Penuh Properti (Grid 2-3 Kolom)
  return (
    <div className="w-full bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Properti Favorit &amp; Pilihan Lain
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {favoriteListings.length} Properti
            </span>
          </div>
          <p className="text-xs text-[#687280] mt-0.5">
            Pilihan hunian favorit dan properti lainnya oleh {agentName}
          </p>
        </div>

        <Link
          to={`/agen/${agentSlug}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-slate-100 hover:bg-[#3D77EE] hover:text-white text-slate-800 text-xs font-bold transition-all shadow-2xs"
        >
          <User className="w-3.5 h-3.5" />
          <span>Lihat Etalase Agen</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {favoriteListings.map((item) => (
          <div
            key={item.id}
            className="group rounded-[14px] bg-white border border-[#E2E8F0] hover:border-[#3D77EE]/60 hover:shadow-md transition-all overflow-hidden flex flex-col"
          >
            <div className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden">
              <TapakImage
                src={item.images?.[0] || ""}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                <VerificationBadge tier={item.verification_tier} size="sm" />
                <span
                  className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
                    item.transaction_type === "DIJUAL"
                      ? "bg-emerald-600 text-white"
                      : "bg-[#3D77EE] text-white"
                  }`}
                >
                  {item.transaction_type === "DIJUAL" ? "Dijual" : "Disewakan"}
                </span>
              </div>
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#687280] mb-1">
                  <MapPin className="w-3 h-3 text-[#3D77EE] shrink-0" />
                  <span className="truncate">{item.district}, {item.city}</span>
                </div>

                <Link
                  to={`/property/${item.slug}`}
                  className="text-xs sm:text-sm font-bold text-[#111827] group-hover:text-[#3D77EE] transition-colors line-clamp-2 leading-snug"
                >
                  {item.title}
                </Link>
              </div>

              <div>
                {(isPositiveSpecNumber(item.bedrooms) ||
                  isPositiveSpecNumber(item.bathrooms) ||
                  isPositiveSpecNumber(item.area_sqm)) && (
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 pb-2.5 border-b border-slate-100">
                    {isPositiveSpecNumber(item.bedrooms) && (
                      <div className="flex items-center gap-1">
                        <Bed className="w-3 h-3 text-[#3D77EE]" />
                        <span>{item.bedrooms} KT</span>
                      </div>
                    )}
                    {isPositiveSpecNumber(item.bathrooms) && (
                      <div className="flex items-center gap-1">
                        <Bath className="w-3 h-3 text-[#3D77EE]" />
                        <span>{item.bathrooms} KM</span>
                      </div>
                    )}
                    {isPositiveSpecNumber(item.area_sqm) && (
                      <div className="flex items-center gap-1">
                        <Maximize2 className="w-3 h-3 text-[#3D77EE]" />
                        <span>{item.area_sqm} m²</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2.5">
                  <div>
                    <span className="text-[10px] text-[#687280] block">
                      {item.transaction_type === "DIJUAL" ? "Harga Jual" : "Harga Sewa"}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                      {formatRupiah(item.price)}
                      {item.transaction_type === "DISEWAKAN" && (
                        <span className="text-[10px] font-normal text-[#687280]">/bln</span>
                      )}
                    </span>
                  </div>

                  <Link
                    to={`/property/${item.slug}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-blue-50 hover:bg-[#3D77EE] text-[#3D77EE] hover:text-white border border-blue-200 text-xs font-bold transition-all"
                  >
                    <span>Detail</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
