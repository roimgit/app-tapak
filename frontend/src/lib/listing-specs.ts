import type { ListingItem } from "./types";

export type ListingSpecKey = "bedrooms" | "bathrooms" | "area_sqm" | "land_area_sqm";

export interface ActiveListingSpec {
  key: ListingSpecKey;
  label: string;
  shortText: string;
  valueText: string;
}

export function isPositiveSpecNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function getActiveListingSpecs(
  listing: Pick<ListingItem, "bedrooms" | "bathrooms" | "area_sqm" | "land_area_sqm">
): ActiveListingSpec[] {
  const items: ActiveListingSpec[] = [];
  if (isPositiveSpecNumber(listing.bedrooms)) {
    items.push({
      key: "bedrooms",
      label: "Kamar Tidur",
      shortText: `${listing.bedrooms} KT`,
      valueText: `${listing.bedrooms} KT`,
    });
  }
  if (isPositiveSpecNumber(listing.bathrooms)) {
    items.push({
      key: "bathrooms",
      label: "Kamar Mandi",
      shortText: `${listing.bathrooms} KM`,
      valueText: `${listing.bathrooms} KM`,
    });
  }
  if (isPositiveSpecNumber(listing.area_sqm)) {
    items.push({
      key: "area_sqm",
      label: "Luas Bangunan",
      shortText: isPositiveSpecNumber(listing.land_area_sqm)
        ? `LB ${listing.area_sqm} m²`
        : `${listing.area_sqm} m²`,
      valueText: `${listing.area_sqm} m²`,
    });
  }
  if (isPositiveSpecNumber(listing.land_area_sqm)) {
    items.push({
      key: "land_area_sqm",
      label: "Luas Tanah",
      shortText: `LT ${listing.land_area_sqm} m²`,
      valueText: `${listing.land_area_sqm} m²`,
    });
  }
  return items;
}

export function formatCombinedAreaLabel(
  areaSqm?: number | null,
  landAreaSqm?: number | null
): string | null {
  const hasArea = isPositiveSpecNumber(areaSqm);
  const hasLand = isPositiveSpecNumber(landAreaSqm);
  if (hasLand && hasArea) return `LT ${landAreaSqm} / LB ${areaSqm} m²`;
  if (hasLand) return `LT ${landAreaSqm} m²`;
  if (hasArea) return `${areaSqm} m²`;
  return null;
}
