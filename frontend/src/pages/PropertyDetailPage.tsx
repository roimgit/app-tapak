import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import CostCalculatorWidget from "@/components/CostCalculatorWidget";
import PropertyHeader from "@/components/property/PropertyHeader";
import PropertyGallery from "@/components/property/PropertyGallery";
import PropertySpecs from "@/components/property/PropertySpecs";
import PropertyLegalSection from "@/components/property/PropertyLegalSection";
import PropertyCostBreakdown from "@/components/property/PropertyCostBreakdown";
import PropertyAgentSidebar from "@/components/property/PropertyAgentSidebar";
import NearbyAmenities from "@/components/property/NearbyAmenities";
import PropertyTestimonialsSection from "@/components/property/PropertyTestimonialsSection";
import Tour360Section from "@/components/tour360/Tour360Section";
import AgentOtherListings from "@/components/property/AgentOtherListings";
import { fetchListingBySlug, trackListingView } from "@/lib/api";
import { ListingItem } from "@/lib/types";

export default function PropertyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [listing, setListing] = useState<ListingItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    fetchListingBySlug(slug)
      .then((data) => {
        setListing(data);
        if (data?.id) {
          trackListingView(data.id);
        }
      })
      .catch(() => {
        setListing(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#3D77EE]" />
        <span className="text-sm font-semibold text-[#111827]">Memuat detail properti...</span>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-[#111827]">Properti Tidak Ditemukan</h2>
        <p className="text-sm text-[#687280] mt-2 mb-6">
          Listing yang Anda cari mungkin sudah tidak tersedia atau link salah.
        </p>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3D77EE] hover:bg-[#2B55AB] text-white text-sm font-bold rounded-[6px] shadow-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Explore</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full space-y-8">
      <PropertyHeader listing={listing} />
      <PropertyGallery images={listing.images} title={listing.title} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <PropertySpecs listing={listing} />
          <Tour360Section listing={listing} compact={false} />
          <PropertyLegalSection listing={listing} />
          <PropertyCostBreakdown listing={listing} />
          {listing.transaction_type === "DISEWAKAN" && (
            <CostCalculatorWidget
              title={`Simulasi Biaya Kontrak: ${listing.title}`}
              initialRent={listing.price}
              initialMaintenance={listing.maintenance_fee}
              initialUtility={listing.utility_estimate}
              initialDeposit={listing.deposit}
            />
          )}
          <NearbyAmenities
            latitude={listing.latitude}
            longitude={listing.longitude}
            propertyTitle={listing.title}
          />
          <AgentOtherListings
            agentName={listing.agent_name}
            currentListingId={listing.id}
            compact={false}
          />
          <PropertyTestimonialsSection
            propertyId={listing.id}
            propertySlug={listing.slug}
            propertyTitle={listing.title}
          />
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-24">
            <PropertyAgentSidebar listing={listing} />
          </div>
        </div>
      </div>
    </div>
  );
}
