import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bed, Bath, Maximize2, MapPin, ArrowRight, ShieldCheck, User } from "lucide-react";
import { ListingItem } from "@/lib/types";
import { fetchListings } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { slugifyAgent } from "@/lib/agents";
import TapakImage from "@/components/ui/TapakImage";
import VerificationBadge from "@/components/ui/VerificationBadge";

interface AgentOtherListingsProps {
  agentName: string;
  currentListingId: string;
  compact?: boolean;
  onSelectListing?: (listing: ListingItem) => void;
}

export default function AgentOtherListings({
  agentName,
  currentListingId,
  compact = false,
  onSelectListing,
}: AgentOtherListingsProps) {
  const [otherListings, setOtherListings] = useState<ListingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!agentName) return;
    setIsLoading(true);
    fetchListings()
      .then((all) => {
        const normalizedTarget = agentName.toLowerCase().trim();
        const matches = all.filter(
          (l) =>
            l.agent_name.toLowerCase().trim() === normalizedTarget &&
            l.id !== currentListingId
        );
        setOtherListings(matches);
      })
      .catch((err) => {
        console.error("Gagal mengambil listing lain oleh agen:", err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [agentName, currentListingId]);

  if (isLoading) {
    return (
      <div className="p-4 rounded-[14px] bg-slate-50 border border-[#E2E8F0] animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
        <div className="h-20 bg-slate-200 rounded w-full" />
      </div>
    );
  }

  const agentSlug = slugifyAgent(agentName);

  if (otherListings.length === 0) {
    return (
      <div className="p-4 rounded-[14px] bg-white border border-[#E2E8F0] shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-50 text-[#3D77EE] flex items-center justify-center text-xs font-bold shrink-0">
              {agentName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
                Properti Lain oleh {agentName}
              </h4>
              <span className="text-[11px] text-[#687280]">Agen Terverifikasi Tapak.</span>
            </div>
          </div>
          <Link
            to={`/agen/${agentSlug}`}
            className="text-[11px] font-bold text-[#3D77EE] hover:underline shrink-0"
          >
            Lihat Profil &rarr;
          </Link>
        </div>
        <p className="text-xs text-[#687280] leading-relaxed">
          Saat ini belum ada listing aktif lainnya dari agen ini. Kunjungi profil etalase untuk informasi kontak dan riwayat transaksi.
        </p>
      </div>
    );
  }

  // Tampilan Compact (Untuk Drawer/Panel di Halaman Explore)
  if (compact) {
    return (
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] p-3.5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[#3D77EE] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
              {agentName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-[#111827] truncate">
                Properti Lain oleh {agentName}
              </h4>
              <span className="text-[10px] text-[#687280]">
                {otherListings.length} listing lainnya tersedia
              </span>
            </div>
          </div>

          <Link
            to={`/agen/${agentSlug}`}
            target="_blank"
            className="text-[10.5px] font-bold text-[#3D77EE] hover:text-[#2B55AB] shrink-0"
          >
            Etalase &rarr;
          </Link>
        </div>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 slim-scrollbar">
          {otherListings.map((item) => {
            const itemUrl = item.slug ? `/property/${item.slug}` : `/explore?id=${item.id}`;
            return (
              <div
                key={item.id}
                className="group p-2 rounded-[10px] bg-slate-50 hover:bg-blue-50/40 border border-[#E2E8F0] hover:border-[#3D77EE]/60 transition-all flex gap-2.5 items-center"
              >
                <div className="w-18 h-16 rounded-[8px] overflow-hidden bg-slate-200 shrink-0 relative">
                  <TapakImage
                    src={item.images?.[0] || ""}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute top-1 left-1">
                    <span
                      className={`px-1 py-0.2 rounded text-[8.5px] font-bold ${
                        item.transaction_type === "DIJUAL"
                          ? "bg-emerald-600 text-white"
                          : "bg-[#3D77EE] text-white"
                      }`}
                    >
                      {item.transaction_type === "DIJUAL" ? "Jual" : "Sewa"}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <h5 className="text-xs font-bold text-[#111827] truncate group-hover:text-[#3D77EE] transition-colors">
                    {item.title}
                  </h5>
                  <div className="flex items-center gap-1 text-[10px] text-[#687280] mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-[#3D77EE] shrink-0" />
                    <span className="truncate">{item.district}, {item.city}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-1">
                    <span className="text-xs font-extrabold text-[#111827]">
                      {formatRupiah(item.price)}
                      {item.transaction_type === "DISEWAKAN" && (
                        <span className="text-[9.5px] font-normal text-[#687280]">/bln</span>
                      )}
                    </span>

                    {onSelectListing ? (
                      <button
                        type="button"
                        onClick={() => onSelectListing(item)}
                        className="px-2 py-0.5 rounded-[4px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-[10px] font-bold transition-colors cursor-pointer"
                      >
                        Lihat
                      </button>
                    ) : (
                      <Link
                        to={itemUrl}
                        target="_blank"
                        className="px-2 py-0.5 rounded-[4px] bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-[10px] font-bold transition-colors"
                      >
                        Buka
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Tampilan Halaman Penuh Properti (Grid 2-3 Kolom Elegan)
  return (
    <div className="w-full bg-white rounded-[18px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[#111827]">
              Properti Lain oleh {agentName}
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#3D77EE] border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {otherListings.length} Properti
            </span>
          </div>
          <p className="text-xs text-[#687280] mt-0.5">
            Pilihan hunian lainnya yang dikelola dan diverifikasi langsung oleh agen properti ini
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
        {otherListings.map((item) => (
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
                <div className="flex items-center gap-3 text-[11px] text-slate-600 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-1">
                    <Bed className="w-3 h-3 text-[#3D77EE]" />
                    <span>{item.bedrooms} KT</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Bath className="w-3 h-3 text-[#3D77EE]" />
                    <span>{item.bathrooms} KM</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Maximize2 className="w-3 h-3 text-[#3D77EE]" />
                    <span>{item.area_sqm} m²</span>
                  </div>
                </div>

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
