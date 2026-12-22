import { useState } from "react";
import { useMarketplaceListings } from "@/hooks/useMarketplaceListings";
import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import MarketplaceToolbar from "@/components/marketplace/MarketplaceToolbar";
import MarketplaceFilterSidebar from "@/components/marketplace/MarketplaceFilterSidebar";
import MarketplaceMobileDrawer from "@/components/marketplace/MarketplaceMobileDrawer";
import MarketplacePropertyCard from "@/components/marketplace/MarketplacePropertyCard";
import MarketplaceGridState from "@/components/marketplace/MarketplaceGridState";

export default function MarketplacePage() {
  const {
    listings,
    categoryCounts,
    availableCities,
    isLoading,
    error,
    priceRangeError,
    filters,
    sort,
    setFilter,
    setPriceRange,
    setSort,
    resetFilters,
    activeFilterCount,
    retry,
  } = useMarketplaceListings();

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F3F6FB]">
      <MarketplaceHeader
        query={filters.q}
        transactionType={filters.transaction_type}
        selectedType={filters.type}
        categoryCounts={categoryCounts}
        onQueryChange={(val) => setFilter("q", val)}
        onTransactionTypeChange={(val) => setFilter("transaction_type", val)}
        onCategoryChange={(val) => setFilter("type", val)}
      />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <aside className="hidden lg:block w-[280px] shrink-0 sticky top-24">
            <MarketplaceFilterSidebar
              filters={filters}
              priceRangeError={priceRangeError}
              availableCities={availableCities}
              hasActiveFilters={activeFilterCount > 0}
              onSetFilter={setFilter}
              onSetPriceRange={setPriceRange}
              onReset={resetFilters}
            />
          </aside>

          <MarketplaceMobileDrawer
            isOpen={mobileFilterOpen}
            onClose={() => setMobileFilterOpen(false)}
          >
            <MarketplaceFilterSidebar
              filters={filters}
              priceRangeError={priceRangeError}
              availableCities={availableCities}
              hasActiveFilters={activeFilterCount > 0}
              onSetFilter={setFilter}
              onSetPriceRange={setPriceRange}
              onReset={resetFilters}
              isDrawer
              onCloseMobile={() => setMobileFilterOpen(false)}
            />
          </MarketplaceMobileDrawer>

          <div className="flex-1 min-w-0 w-full space-y-5">
            <MarketplaceToolbar
              totalResults={listings.length}
              filters={filters}
              sort={sort}
              activeFilterCount={activeFilterCount}
              onSortChange={setSort}
              onClearFilter={setFilter}
              onResetAll={resetFilters}
              onOpenMobileFilter={() => setMobileFilterOpen(true)}
            />

            {isLoading ? (
              <MarketplaceGridState mode="loading" />
            ) : error ? (
              <MarketplaceGridState mode="error" errorMessage={error} onRetry={retry} />
            ) : listings.length === 0 ? (
              <MarketplaceGridState mode="empty" onReset={resetFilters} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {listings.map((listing) => (
                  <MarketplacePropertyCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
