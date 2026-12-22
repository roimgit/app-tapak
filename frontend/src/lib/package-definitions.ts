export interface PackageDefinition {
  id: string;
  name: string;
  standardPrice: number;
  standardPeriod: string;
  standardDays: number;
  discountPrice: number;
  discountPeriod: string;
  discountDays: number;
  quotaListing: number;
  features: string[];
  recommended?: boolean;
  includeAdSlot?: boolean;
  adSlotType?: "BILLBOARD_HOME" | "PROMO_POPUP";
  adDurationDays?: number;
  isActive: boolean;
}

export async function fetchPackages(): Promise<PackageDefinition[]> {
  const res = await fetch("/api/packages");
  if (!res.ok) return [];
  const json = await res.json();
  return json.success && Array.isArray(json.data) ? json.data : [];
}
