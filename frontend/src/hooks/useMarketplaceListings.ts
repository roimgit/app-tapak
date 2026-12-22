import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ListingItem, TransactionType, VerificationTier } from "@/lib/types";
import { fetchCategoryCounts, fetchListings } from "@/lib/api";
import { MOCK_LISTINGS } from "@/lib/mock-data";
import {
  MarketplaceFilters,
  MarketplaceSort,
  getPriceRangeError,
  parseFiltersFromParams,
  parseSafeBedrooms,
  parseSafeSort,
  sanitizePriceInput,
  sortMarketplaceListings,
} from "@/lib/marketplace-utils";

export type { MarketplaceFilters, MarketplaceSort };

function buildSearchParams(
  filters: MarketplaceFilters,
  sort: MarketplaceSort
): URLSearchParams {
  const next = new URLSearchParams();
  // Jangan trim q saat menulis ke URL agar pengguna tetap bisa mengetik spasi (query multi-kata)
  if (filters.q.length > 0) next.set("q", filters.q);
  if (filters.transaction_type) next.set("transaction_type", filters.transaction_type);
  if (filters.type) next.set("type", filters.type);
  if (filters.tier) next.set("tier", filters.tier);
  if (filters.city) next.set("city", filters.city);
  if (filters.min_price) next.set("min_price", filters.min_price);
  if (filters.max_price) next.set("max_price", filters.max_price);
  if (filters.bedrooms > 0) next.set("bedrooms", String(filters.bedrooms));
  if (sort !== "terbaru") next.set("sort", sort);
  return next;
}

export function useMarketplaceListings() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Sumber kebenaran tunggal dari URL (mendukung navigasi ulang & Back/Forward browser)
  const filters = useMemo(() => parseFiltersFromParams(searchParams), [searchParams]);
  const sort = useMemo(() => parseSafeSort(searchParams.get("sort")), [searchParams]);
  const priceRangeError = useMemo(
    () => getPriceRangeError(filters.min_price, filters.max_price),
    [filters.min_price, filters.max_price]
  );

  // Kunci filter stabil tanpa sort agar perubahan urutan tidak memicu refetch API
  const normalizedFilterKey = useMemo(
    () =>
      JSON.stringify({
        q: filters.q.trim(),
        transaction_type: filters.transaction_type,
        type: filters.type,
        tier: filters.tier,
        city: filters.city,
        min_price: filters.min_price,
        max_price: filters.max_price,
        bedrooms: filters.bedrooms,
      }),
    [
      filters.q,
      filters.transaction_type,
      filters.type,
      filters.tier,
      filters.city,
      filters.min_price,
      filters.max_price,
      filters.bedrooms,
    ]
  );

  const [reloadTick, setReloadTick] = useState(0);
  const [rawListings, setRawListings] = useState<ListingItem[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string>("");

  const requestKey = `${normalizedFilterKey}|${reloadTick}`;
  const isLoading = !priceRangeError && loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    fetchCategoryCounts()
      .then((counts) => {
        if (!cancelled) setCategoryCounts(counts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  useEffect(() => {
    if (priceRangeError) return;
    let cancelled = false;
    const parsed = JSON.parse(normalizedFilterKey) as MarketplaceFilters;

    const timer = setTimeout(() => {
      fetchListings({
        query: parsed.q || undefined,
        property_type: parsed.type || undefined,
        transaction_type: (parsed.transaction_type as TransactionType) || undefined,
        city: parsed.city || undefined,
        verification_tier: (parsed.tier as VerificationTier) || undefined,
        min_price: parsed.min_price ? Number(parsed.min_price) : undefined,
        max_price: parsed.max_price ? Number(parsed.max_price) : undefined,
        bedrooms: parsed.bedrooms > 0 ? parsed.bedrooms : undefined,
      })
        .then((data) => {
          if (cancelled) return;
          setRawListings(data);
          setError(null);
          setLoadedKey(requestKey);
        })
        .catch(() => {
          if (cancelled) return;
          setError("Gagal memuat katalog properti. Silakan coba lagi.");
          setLoadedKey(requestKey);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalizedFilterKey, priceRangeError, requestKey]);

  const setFilter = useCallback(
    <K extends keyof MarketplaceFilters>(key: K, rawValue: MarketplaceFilters[K]) => {
      setSearchParams(
        (prev) => {
          const current = parseFiltersFromParams(prev);
          const currentSort = parseSafeSort(prev.get("sort"));
          let sanitized: MarketplaceFilters[K] = rawValue;
          if (key === "min_price" || key === "max_price") {
            sanitized = sanitizePriceInput(String(rawValue)) as MarketplaceFilters[K];
          } else if (key === "bedrooms") {
            sanitized = parseSafeBedrooms(String(rawValue)) as MarketplaceFilters[K];
          }
          return buildSearchParams({ ...current, [key]: sanitized }, currentSort);
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setPriceRange = useCallback(
    (minPrice: string, maxPrice: string) => {
      setSearchParams(
        (prev) => {
          const current = parseFiltersFromParams(prev);
          const currentSort = parseSafeSort(prev.get("sort"));
          return buildSearchParams(
            {
              ...current,
              min_price: sanitizePriceInput(minPrice),
              max_price: sanitizePriceInput(maxPrice),
            },
            currentSort
          );
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setSort = useCallback(
    (nextSort: MarketplaceSort) => {
      setSearchParams(
        (prev) => buildSearchParams(parseFiltersFromParams(prev), nextSort),
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const resetFilters = useCallback(() => {
    setError(null);
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const retry = useCallback(() => {
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  const listings = useMemo(
    () => sortMarketplaceListings(rawListings, sort),
    [rawListings, sort]
  );

  const availableCities = useMemo(() => {
    const citySet = new Set<string>();
    MOCK_LISTINGS.forEach((item) => item.city && citySet.add(item.city));
    rawListings.forEach((item) => item.city && citySet.add(item.city));
    return Array.from(citySet).sort((a, b) => a.localeCompare(b, "id"));
  }, [rawListings]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.q.trim()) count++;
    if (filters.transaction_type) count++;
    if (filters.type) count++;
    if (filters.city) count++;
    if (filters.tier) count++;
    if (filters.min_price || filters.max_price) count++;
    if (filters.bedrooms > 0) count++;
    return count;
  }, [filters]);

  return {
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
  };
}
