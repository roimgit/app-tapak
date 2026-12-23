import { Link } from "react-router-dom";
import { MapPin, Bed, Bath, Maximize2, Map, ArrowUpRight } from "lucide-react";
import { ListingItem } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { formatCombinedAreaLabel, isPositiveSpecNumber } from "@/lib/listing-specs";
import { formatCertificateLabel } from "@/lib/marketplace-utils";
import TapakImage from "@/components/ui/TapakImage";
import VerificationBadge from "@/components/ui/VerificationBadge";

interface MarketplacePropertyCardProps {
  listing: ListingItem;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";

export default function MarketplacePropertyCard({ listing }: MarketplacePropertyCardProps) {
  const isSale = listing.transaction_type === "DIJUAL";
  const imageSrc = listing.images?.[0] || FALLBACK_IMAGE;
  const exploreHref = `/explore?slug=${encodeURIComponent(listing.slug)}`;
  const detailHref = `/property/${encodeURIComponent(listing.slug)}`;

  return (
    <article className="group bg-white border border-[#E2E8F0] hover:border-[#3D77EE] rounded-[18px] overflow-hidden flex flex-col transition-colors">
      <Link to={detailHref} className="relative block aspect-[4/3] bg-slate-100 overflow-hidden">
        <TapakImage
          src={imageSrc}
          alt={listing.title}
          fill
          className="object-cover group-hover:scale-103 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold uppercase tracking-wider bg-[#111827]/85 text-white">
            {listing.property_type}
          </span>
          <span
            className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold uppercase tracking-wider ${
              isSale ? "bg-[#3D77EE] text-white" : "bg-white text-[#111827] border border-[#E2E8F0]"
            }`}
          >
            {isSale ? "Dijual" : "Disewakan"}
          </span>
        </div>

        {listing.verification_tier && listing.verification_tier !== "NONE" && (
          <div className="absolute bottom-3 left-3">
            <VerificationBadge tier={listing.verification_tier} size="sm" />
          </div>
        )}
      </Link>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#687280]">
            <MapPin className="w-3.5 h-3.5 text-[#3D77EE] shrink-0" />
            <span className="truncate">
              {listing.district}, {listing.city}
            </span>
          </div>

          <Link
            to={detailHref}
            className="block text-base font-bold text-[#111827] group-hover:text-[#3D77EE] transition-colors line-clamp-2 leading-snug"
            title={listing.title}
          >
            {listing.title}
          </Link>

          {(isPositiveSpecNumber(listing.bedrooms) ||
            isPositiveSpecNumber(listing.bathrooms) ||
            formatCombinedAreaLabel(listing.area_sqm, listing.land_area_sqm)) && (
            <div className="flex items-center gap-3.5 py-2 border-y border-[#E2E8F0] text-xs font-medium text-[#687280]">
              {isPositiveSpecNumber(listing.bedrooms) && (
                <span className="inline-flex items-center gap-1">
                  <Bed className="w-3.5 h-3.5 text-[#687280]" />
                  {listing.bedrooms} KT
                </span>
              )}
              {isPositiveSpecNumber(listing.bathrooms) && (
                <span className="inline-flex items-center gap-1">
                  <Bath className="w-3.5 h-3.5 text-[#687280]" />
                  {listing.bathrooms} KM
                </span>
              )}
              {(() => {
                const areaLabel = formatCombinedAreaLabel(listing.area_sqm, listing.land_area_sqm);
                if (!areaLabel) return null;
                return (
                  <span className="inline-flex items-center gap-1 truncate">
                    <Maximize2 className="w-3.5 h-3.5 text-[#687280] shrink-0" />
                    {areaLabel}
                  </span>
                );
              })()}
            </div>
          )}

          <div className="text-xs text-[#687280] truncate">
            {isSale && listing.certificate_type
              ? `Sertifikat ${formatCertificateLabel(listing.certificate_type)}`
              : listing.maintenance_fee > 0
                ? `Biaya pemeliharaan ${formatRupiah(listing.maintenance_fee)}/bln`
                : "Transparansi biaya terverifikasi"}
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div>
            <span className="block text-xs font-medium text-[#687280]">
              {isSale ? "Harga Jual" : "Harga Sewa"}
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-extrabold text-[#111827] truncate">
                {formatRupiah(listing.price)}
              </span>
              {!isSale && <span className="text-xs text-[#687280] shrink-0">/bln</span>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={exploreHref}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-[10px] text-xs font-bold text-[#3D77EE] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
            >
              <Map className="w-3.5 h-3.5 shrink-0" />
              <span>Explore</span>
            </Link>
            <Link
              to={detailHref}
              className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-[10px] text-xs font-bold text-white bg-[#3D77EE] hover:bg-[#2B55AB] transition-colors"
            >
              <span>Lihat Detail</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
