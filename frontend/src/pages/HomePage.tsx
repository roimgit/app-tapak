import { useState, useEffect } from "react";
import HeroSearchSection from "@/components/home/HeroSearchSection";
import HomeBillboardBanner from "@/components/home/HomeBillboardBanner";
import CategorySection from "@/components/home/CategorySection";
import ArticleHighlightSection from "@/components/home/ArticleHighlightSection";
import PromoSection from "@/components/home/PromoSection";
import FeaturedSection from "@/components/home/FeaturedSection";
import PillarsSection from "@/components/home/PillarsSection";
import { fetchListings } from "@/lib/api";
import { ListingItem } from "@/lib/types";
import { MOCK_LISTINGS } from "@/lib/mock-data";

export default function HomePage() {
  const [listings, setListings] = useState<ListingItem[]>(() => MOCK_LISTINGS.slice(0, 6));

  useEffect(() => {
    fetchListings().then((data) => {
      if (data && data.length > 0) {
        setListings(data.slice(0, 6));
      }
    });
  }, []);

  return (
    <div className="flex flex-col">
      <HomeBillboardBanner />
      <HeroSearchSection />
      <CategorySection />
      <ArticleHighlightSection />
      <PromoSection />
      <FeaturedSection listings={listings} />
      <PillarsSection />
    </div>
  );
}
