import { Link } from "react-router-dom";
import { Award, ArrowRight, Building2 } from "lucide-react";
import PropertyCard from "@/components/property/PropertyCard";
import { ListingItem } from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";

interface FeaturedSectionProps {
  listings: ListingItem[];
  isLoading?: boolean;
}

export default function FeaturedSection({ listings, isLoading = false }: FeaturedSectionProps) {
  const { t } = useLanguage();

  return (
    <section className="py-16 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#3D77EE] uppercase tracking-wider mb-2">
            <Award className="w-4 h-4" />
            <span>{t("feat.badge", "Pilihan Kurator Tapak.")}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
            {t("feat.title", "Hunian Rekomendasi Terverifikasi")}
          </h2>
          <p className="text-sm text-[#687280] mt-1">
            {t(
              "feat.subtitle",
              "Audit fisik komprehensif, kepemilikan terjamin, dan tanpa mark-up IPL"
            )}
          </p>
        </div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 hover:border-[#3D77EE] text-sm font-bold text-[#111827] hover:text-[#3D77EE] rounded-[6px] transition-all shadow-xs"
        >
          <span>{t("feat.explore_all", "Explore Semua Properti")}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[360px] rounded-[18px] bg-white border border-[#E2E8F0] animate-pulse"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-[18px] border border-[#E2E8F0] p-10 text-center space-y-2">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#111827]">Belum Ada Properti Tersedia</p>
          <p className="text-xs text-[#687280]">
            Katalog hunian terverifikasi akan tampil di sini setelah dipublikasikan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </section>
  );
}
