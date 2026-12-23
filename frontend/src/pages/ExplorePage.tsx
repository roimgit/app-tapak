import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { BoundsFilter, ListingItem, TransactionType, VerificationTier } from "@/lib/types";
import { fetchListingBySlug, fetchListings, trackListingView } from "@/lib/api";
import ExploreFilterBar from "@/components/explore/ExploreFilterBar";
import ExploreListPanel from "@/components/explore/ExploreListPanel";
import ExploreDetailPanel from "@/components/explore/ExploreDetailPanel";
import InteractiveMap from "@/components/map/InteractiveMap";

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Baca filter langsung dari URL agar navigasi ulang (/explore?city=..., ?slug=...) & Back/Forward selalu sinkron
  const searchQuery = searchParams.get("q") || searchParams.get("query") || "";
  const selectedType = searchParams.get("type") || "";
  const selectedTier = searchParams.get("tier") || "";
  const selectedCity = searchParams.get("city") || "";
  const selectedTransactionType = searchParams.get("transaction_type") || "";
  const urlSlug = searchParams.get("slug") || "";

  const [allListings, setAllListings] = useState<ListingItem[]>([]);
  const [mapBounds, setMapBounds] = useState<BoundsFilter | undefined>(undefined);
  const [loadedKey, setLoadedKey] = useState<string>("");
  const [isListOpen, setIsListOpen] = useState(true);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);
  const [detailedListingId, setDetailedListingId] = useState<string | null>(null);
  const [hydratedDetail, setHydratedDetail] = useState<ListingItem | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        q: searchQuery.trim(),
        t: selectedType,
        c: selectedCity,
        vr: selectedTier,
        tx: selectedTransactionType,
        b: mapBounds || null,
        s: urlSlug,
      }),
    [searchQuery, selectedType, selectedCity, selectedTier, selectedTransactionType, mapBounds, urlSlug]
  );
  const isLoading = loadedKey !== requestKey;

  const handledSlugRef = useRef<string | null>(null);
  const pinnedDeepLinkRef = useRef<ListingItem | null>(null);

  const updateUrlParam = useCallback(
    (key: string, value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (key === "q") next.delete("query");
          if (value.length > 0) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    let cancelled = false;
    fetchListings(
      {
        query: searchQuery.trim() || undefined,
        property_type: selectedType || undefined,
        city: selectedCity || undefined,
        verification_tier: (selectedTier as VerificationTier) || undefined,
        transaction_type: (selectedTransactionType as TransactionType) || undefined,
      },
      mapBounds
    ).then(async (data) => {
      if (cancelled || !Array.isArray(data)) return;

      let merged = data;
      if (!urlSlug) {
        handledSlugRef.current = null;
        pinnedDeepLinkRef.current = null;
      } else if (handledSlugRef.current !== urlSlug) {
        pinnedDeepLinkRef.current = null;

        let match = data.find((l) => l.slug === urlSlug);
        if (!match) {
          const fetchedBySlug = await fetchListingBySlug(urlSlug);
          if (cancelled) return;
          if (fetchedBySlug) {
            match = fetchedBySlug;
            pinnedDeepLinkRef.current = fetchedBySlug;
            setHydratedDetail(fetchedBySlug);
          }
        }

        // Tandai slug selesai diproses hanya setelah hasil (match atau 404) diterima tanpa dibatalkan
        handledSlugRef.current = urlSlug;
        if (match) {
          setSelectedListingId(match.id);
          setDetailedListingId(match.id);
          setIsListOpen(true);
        } else {
          setSelectedListingId(null);
          setDetailedListingId(null);
        }
      }

      // Pertahankan listing deep-link yang dipin agar tidak hilang saat pan/zoom refetch
      const pinned = pinnedDeepLinkRef.current;
      if (pinned && !merged.some((item) => item.id === pinned.id)) {
        merged = [pinned, ...merged];
      }

      setAllListings(merged);
      setLoadedKey(requestKey);
    }).catch(() => {
      if (!cancelled) setLoadedKey(requestKey);
    });
    return () => {
      cancelled = true;
    };
  }, [searchQuery, selectedType, selectedCity, selectedTier, selectedTransactionType, mapBounds, urlSlug, requestKey]);

  const selectedSummaryListing = useMemo(() => {
    if (!detailedListingId) return null;
    return allListings.find((l) => l.id === detailedListingId) || null;
  }, [detailedListingId, allListings]);

  // Hidrasi detail lengkap hanya jika slug belum terhidrasi sebelumnya (hindari fetch duplikat)
  useEffect(() => {
    const targetSlug = selectedSummaryListing?.slug;
    if (!targetSlug || hydratedDetail?.slug === targetSlug) return;
    let cancelled = false;
    fetchListingBySlug(targetSlug).then((detail) => {
      if (!cancelled && detail) {
        setHydratedDetail(detail);
        trackListingView(detail.id);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedSummaryListing?.slug, hydratedDetail?.slug]);

  const detailedListing =
    hydratedDetail && hydratedDetail.id === detailedListingId
      ? hydratedDetail
      : selectedSummaryListing;

  const hasActiveFilters = Boolean(
    searchQuery || selectedType || selectedCity || selectedTier || selectedTransactionType
  );

  const handleResetFilters = useCallback(() => {
    setMapBounds(undefined);
    setDetailedListingId(null);
    setSelectedListingId(null);
    handledSlugRef.current = null;
    pinnedDeepLinkRef.current = null;
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const handleSelectListing = useCallback((id: string | null) => {
    setSelectedListingId(id);
  }, []);

  const handleViewDetail = useCallback((id: string) => {
    setSelectedListingId(id);
    setDetailedListingId(id);
    setIsListOpen(true);
  }, []);

  const handleBoundsChange = useCallback((bounds: BoundsFilter) => {
    setMapBounds(bounds);
  }, []);

  const handleBackToList = useCallback(() => {
    setDetailedListingId(null);
    handledSlugRef.current = null;
    pinnedDeepLinkRef.current = null;
    if (searchParams.has("slug")) {
      const next = new URLSearchParams(searchParams);
      next.delete("slug");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleToggleListOpen = useCallback(() => {
    setIsListOpen(true);
  }, []);

  return (
    <div className="w-full h-full flex-1 min-h-0 flex flex-col bg-[#F3F6FB] overflow-hidden">
      <ExploreFilterBar
        searchQuery={searchQuery}
        setSearchQuery={(val) => updateUrlParam("q", val)}
        selectedTransactionType={selectedTransactionType}
        setSelectedTransactionType={(val) => updateUrlParam("transaction_type", val)}
        selectedType={selectedType}
        setSelectedType={(val) => updateUrlParam("type", val)}
        selectedTier={selectedTier}
        setSelectedTier={(val) => updateUrlParam("tier", val)}
        mobileView={mobileView}
        setMobileView={setMobileView}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        isDetailActive={Boolean(detailedListing)}
        onBackToList={handleBackToList}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden relative p-3 sm:p-4 gap-3">
        <div
          className={`h-full min-h-0 z-10 transition-all duration-300 ${
            isListOpen ? "w-full lg:w-[460px] xl:w-[500px]" : "w-0 overflow-hidden"
          } ${mobileView === "map" ? "hidden lg:block" : "block"}`}
        >
          {detailedListing ? (
            <ExploreDetailPanel listing={detailedListing} onBack={handleBackToList} />
          ) : (
            <ExploreListPanel
              listings={allListings}
              isLoading={isLoading}
              selectedListingId={selectedListingId}
              hoveredListingId={hoveredListingId}
              onSelectListing={handleSelectListing}
              onHoverListing={setHoveredListingId}
              onViewDetail={handleViewDetail}
              onReset={handleResetFilters}
              onClosePanel={() => setIsListOpen(false)}
              mobileView={mobileView}
            />
          )}
        </div>

        <div
          className={`flex-1 h-full min-h-0 relative ${
            mobileView === "list" ? "hidden lg:block" : "block"
          }`}
        >
          <InteractiveMap
            listings={allListings}
            selectedListingId={selectedListingId}
            hoveredListingId={hoveredListingId}
            onSelectListing={handleSelectListing}
            onViewDetail={handleViewDetail}
            onBoundsChange={handleBoundsChange}
            isListOpen={isListOpen}
            onToggleListOpen={handleToggleListOpen}
          />
        </div>
      </div>
    </div>
  );
}
