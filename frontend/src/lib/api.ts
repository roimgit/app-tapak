import { BoundsFilter, ListingItem, ListingFilters } from "./types";
import { MOCK_LISTINGS } from "./mock-data";

const API_BASE = "/api/v1";

function filterLocalMockListings(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): ListingItem[] {
  return MOCK_LISTINGS.filter((item) => {
    if (bounds) {
      if (
        item.latitude < bounds.minLat ||
        item.latitude > bounds.maxLat ||
        item.longitude < bounds.minLng ||
        item.longitude > bounds.maxLng
      ) {
        return false;
      }
    }
    if (filters?.property_type && filters.property_type !== "Semua") {
      if (item.property_type !== filters.property_type) return false;
    }
    if (filters?.transaction_type && item.transaction_type !== filters.transaction_type) {
      return false;
    }
    if (filters?.verification_tier && item.verification_tier !== filters.verification_tier) {
      return false;
    }
    if (filters?.city && !item.city.toLowerCase().includes(filters.city.toLowerCase())) {
      return false;
    }
    if (filters?.min_price !== undefined && item.price < filters.min_price) return false;
    if (filters?.max_price !== undefined && item.price > filters.max_price) return false;
    if (filters?.bedrooms !== undefined && item.bedrooms < filters.bedrooms) return false;
    if (filters?.query) {
      const q = filters.query.toLowerCase();
      const hit =
        item.title.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });
}

/**
 * Fetch listings with optional filter and PostGIS bounding box params.
 * Falls back to filtered MOCK_LISTINGS if backend is unavailable.
 */
export async function fetchListings(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): Promise<ListingItem[]> {
  try {
    const params = new URLSearchParams();
    if (filters?.property_type) params.set("type", filters.property_type);
    if (filters?.transaction_type) params.set("transaction_type", filters.transaction_type);
    if (filters?.city) params.set("city", filters.city);
    if (filters?.min_price !== undefined) params.set("min_price", filters.min_price.toString());
    if (filters?.max_price !== undefined) params.set("max_price", filters.max_price.toString());
    if (filters?.bedrooms !== undefined) params.set("bedrooms", filters.bedrooms.toString());
    if (filters?.verification_tier) params.set("tier", filters.verification_tier);
    if (filters?.query) params.set("q", filters.query);

    if (bounds) {
      params.set("minLat", bounds.minLat.toString());
      params.set("minLng", bounds.minLng.toString());
      params.set("maxLat", bounds.maxLat.toString());
      params.set("maxLng", bounds.maxLng.toString());
    }

    const queryStr = params.toString() ? `?${params.toString()}` : "";
    const res = await fetch(`${API_BASE}/listings${queryStr}`);
    if (!res.ok) throw new Error("Gagal mengambil data properti dari server");

    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data;
    }
    return filterLocalMockListings(filters, bounds);
  } catch (err) {
    console.warn("[Tapak API] Backend API tidak dapat dihubungi, menggunakan data mock:", err);
    return filterLocalMockListings(filters, bounds);
  }
}

/**
 * Fetch single listing by slug or ID.
 */
export async function fetchListingBySlug(slug: string): Promise<ListingItem | null> {
  try {
    const res = await fetch(`${API_BASE}/listings/${encodeURIComponent(slug)}`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch (err) {
    console.warn(`[Tapak API] Gagal fetch detail ${slug} dari backend:`, err);
  }

  const found = MOCK_LISTINGS.find((l) => l.slug === slug || l.id === slug);
  return found || null;
}

/**
 * Fetch category counts.
 */
export async function fetchCategoryCounts(): Promise<Record<string, number>> {
  try {
    const res = await fetch(`${API_BASE}/listings/categories`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch (err) {
    console.warn("[Tapak API] Gagal mengambil kategori dari backend:", err);
  }

  const counts: Record<string, number> = {
    Apartemen: 0,
    Rumah: 0,
    Kost: 0,
    Vila: 0,
    Ruko: 0,
    Kantor: 0,
    Gudang: 0,
    Tanah: 0,
  };
  MOCK_LISTINGS.forEach((item) => {
    if (counts[item.property_type] !== undefined) {
      counts[item.property_type]++;
    }
  });
  return counts;
}
