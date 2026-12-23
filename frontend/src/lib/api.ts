import { BoundsFilter, ListingItem, ListingFilters } from "./types";

const API_BASE = "/api/v1";
const LISTINGS_CLIENT_CACHE_TTL_MS = 20_000;

const listingsClientCache = new Map<string, { expiresAt: number; data: ListingItem[] }>();
const inflightListingsClient = new Map<string, Promise<ListingItem[]>>();

export function invalidateListingsClientCache(): void {
  listingsClientCache.clear();
  inflightListingsClient.clear();
}

export async function fetchListings(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): Promise<ListingItem[]> {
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
  const url = `${API_BASE}/listings${queryStr}`;

  const cached = listingsClientCache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const inflight = inflightListingsClient.get(url);
  if (inflight) {
    return inflight;
  }

  const promise = fetch(url, { credentials: "include" })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error("Gagal mengambil data properti dari server.");
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        listingsClientCache.set(url, {
          data: json.data,
          expiresAt: Date.now() + LISTINGS_CLIENT_CACHE_TTL_MS,
        });
        return json.data as ListingItem[];
      }
      throw new Error(json.error || "Respons server tidak valid.");
    })
    .finally(() => {
      inflightListingsClient.delete(url);
    });

  inflightListingsClient.set(url, promise);
  return promise;
}

export async function fetchListingBySlug(slug: string): Promise<ListingItem | null> {
  const res = await fetch(`${API_BASE}/listings/${encodeURIComponent(slug)}`, {
    credentials: "include",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error("Gagal memuat detail properti dari server.");
  }
  const json = await res.json();
  return json.success && json.data ? json.data : null;
}

export async function fetchCategoryCounts(): Promise<Record<string, number>> {
  const emptyCounts: Record<string, number> = {
    Apartemen: 0,
    Rumah: 0,
    Kost: 0,
    Vila: 0,
    Ruko: 0,
    Kantor: 0,
    Gudang: 0,
    Tanah: 0,
  };

  try {
    const res = await fetch(`${API_BASE}/listings/categories`);
    if (!res.ok) return emptyCounts;
    const json = await res.json();
    return json.success && json.data ? json.data : emptyCounts;
  } catch {
    return emptyCounts;
  }
}

export function trackListingView(listingId: string): void {
  if (!listingId) return;
  fetch(`/api/listings/${encodeURIComponent(listingId)}/view`, {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
}

export function trackListingLead(
  listingId: string,
  payload: {
    lead_type?: "WHATSAPP_CLICK" | "INQUIRY" | "VISIT_SCHEDULE";
    sender_name?: string;
    sender_phone?: string;
    message?: string;
    tag?: string;
  }
): void {
  if (!listingId) return;
  fetch(`/api/listings/${encodeURIComponent(listingId)}/lead`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  }).catch(() => {});
}

export interface OwnerDashboardResponse {
  properties: Array<
    ListingItem & {
      views_count: number;
      leads_count: number;
    }
  >;
  subscription: {
    id: string;
    package_name: string;
    quota_total: number;
    quota_used: number;
    remaining_days: number;
    end_date: string;
  } | null;
  payments: Array<{
    id: string;
    order_id: string;
    amount: number;
    payment_method: string;
    status: string;
    created_at: string;
  }>;
  kpi: {
    whatsappClicksTotal: number;
    whatsappClicksDeltaPct: number;
    sparkline: Array<{ day: string; count: number; height: number; isPeak: boolean }>;
    viewsTotal30d: number;
    viewsAvgPerDay: number;
    statusDistribution: { active: number; pending: number; expired: number };
  };
  recentLeads: Array<{
    id: string;
    name: string;
    phone: string;
    tag: string;
    message: string;
    leadType: string;
    status: string;
    timeAgo: string;
    propertyTitle: string;
    propertyType: "apartment" | "house";
  }>;
  sidebarCounts: {
    propertyCount: number;
    unreadLeadsCount: number;
    visitScheduleCount: number;
  };
}

export async function fetchOwnerDashboard(): Promise<OwnerDashboardResponse> {
  const res = await fetch("/api/owner/dashboard", { credentials: "include" });
  if (!res.ok) {
    throw new Error("Gagal memuat data dashboard owner.");
  }
  const json = await res.json();
  if (!json.success || !json.data) {
    throw new Error(json.error || "Respons dashboard tidak valid.");
  }
  return json.data;
}
