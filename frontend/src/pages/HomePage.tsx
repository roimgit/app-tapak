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

export default function HomePage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchListings()
      .then((data) => {
        if (!cancelled) {
          setListings(Array.isArray(data) ? data.slice(0, 6) : []);
        }
      })
      .catch(() => {
        if (!cancelled) setListings([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col">
      <HomeBillboardBanner />
      <HeroSearchSection />
      <CategorySection />
      <ArticleHighlightSection />
      <PromoSection />
      <FeaturedSection listings={listings} isLoading={isLoading} />
      <PillarsSection />
    </div>
  );
}
