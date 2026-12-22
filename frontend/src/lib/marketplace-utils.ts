import { ListingItem } from "./types";

export type MarketplaceSort =
  | "terbaru"
  | "harga_asc"
  | "harga_desc"
  | "luas_desc"
  | "verifikasi";

export interface MarketplaceFilters {
  q: string;
  transaction_type: string;
  type: string;
  tier: string;
  city: string;
  min_price: string;
  max_price: string;
  bedrooms: number;
}

const TIER_RANK: Record<string, number> = {
  GOLD: 3,
  SILVER: 2,
  BRONZE: 1,
  NONE: 0,
};

const CERTIFICATE_LABELS: Record<string, string> = {
  SHM: "SHM",
  SHGB: "SHGB",
  HGB: "HGB",
  STRATA_TITLE: "Strata Title",
  GIRIK: "Girik",
  BELUM_BERSERTIFIKAT: "Belum Bersertifikat",
};

const TIER_LABELS: Record<string, string> = {
  GOLD: "Verifikasi Gold",
  SILVER: "Verifikasi Silver",
  BRONZE: "Verifikasi Bronze",
  NONE: "Belum Terverifikasi",
};

export function formatTierLabel(tier?: string | null): string {
  if (!tier) return "";
  return TIER_LABELS[tier] || `Verifikasi ${tier}`;
}

export function parseSafePriceParam(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("-")) return "";
  if (!/^\d+$/.test(trimmed)) return "";
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return "";
  return String(Math.floor(parsed));
}

export function sanitizePriceInput(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("-")) return "";
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  if (!digitsOnly) return "";
  const parsed = Number(digitsOnly);
  if (!Number.isFinite(parsed) || parsed <= 0) return "";
  return String(Math.floor(parsed));
}

export function parseSafeBedrooms(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.floor(parsed);
}

export function parseSafeSort(raw: string | null | undefined): MarketplaceSort {
  if (
    raw === "harga_asc" ||
    raw === "harga_desc" ||
    raw === "luas_desc" ||
    raw === "verifikasi"
  ) {
    return raw;
  }
  return "terbaru";
}

export function parseFiltersFromParams(params: URLSearchParams): MarketplaceFilters {
  return {
    q: params.get("q") || params.get("query") || "",
    transaction_type: params.get("transaction_type") || "",
    type: params.get("type") || "",
    tier: params.get("tier") || "",
    city: params.get("city") || "",
    min_price: parseSafePriceParam(params.get("min_price")),
    max_price: parseSafePriceParam(params.get("max_price")),
    bedrooms: parseSafeBedrooms(params.get("bedrooms")),
  };
}

export function getPriceRangeError(minPrice: string, maxPrice: string): string | null {
  if (!minPrice || !maxPrice) return null;
  const minVal = Number(minPrice);
  const maxVal = Number(maxPrice);
  if (Number.isFinite(minVal) && Number.isFinite(maxVal) && minVal > maxVal) {
    return "Harga minimum tidak boleh lebih besar dari harga maksimum.";
  }
  return null;
}

export function sortMarketplaceListings(
  items: ListingItem[],
  sort: MarketplaceSort
): ListingItem[] {
  const list = [...items];
  switch (sort) {
    case "harga_asc":
      return list.sort((a, b) => a.price - b.price);
    case "harga_desc":
      return list.sort((a, b) => b.price - a.price);
    case "luas_desc":
      return list.sort((a, b) => b.area_sqm - a.area_sqm);
    case "verifikasi":
      return list.sort(
        (a, b) =>
          (TIER_RANK[b.verification_tier] ?? 0) - (TIER_RANK[a.verification_tier] ?? 0)
      );
    default:
      return list;
  }
}

export function formatCertificateLabel(cert?: string | null): string {
  if (!cert) return "";
  return CERTIFICATE_LABELS[cert] || cert.replace(/_/g, " ");
}
