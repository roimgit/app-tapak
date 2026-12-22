export type VerificationTier = "NONE" | "BRONZE" | "SILVER" | "GOLD";
export type TransactionType = "DISEWAKAN" | "DIJUAL";
export type CertificateType =
  | "SHM"
  | "SHGB"
  | "HGB"
  | "STRATA_TITLE"
  | "GIRIK"
  | "BELUM_BERSERTIFIKAT";
export type PriceStatus = "NEGO" | "NETT";
export type PaymentMethod = "BISA_KPR" | "CASH_KERAS" | "CASH_BERTAHAP";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ListingSpecs {
  garage?: number;
  carport?: number;
  electricity?: string;
  facing?: string;
  furnishing?: string;
  water_source?: string;
  virtual_tour_url?: string;
  youtube_url?: string;
  floor_plan_url?: string;
}

export interface ListingItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  deposit: number;
  maintenance_fee: number;
  utility_estimate: number;
  verification_tier: VerificationTier;
  transaction_type: TransactionType;
  certificate_type?: CertificateType | null;
  price_status?: PriceStatus | null;
  payment_methods?: PaymentMethod[];
  property_type: "Apartemen" | "Rumah" | "Kost" | "Vila" | "Ruko" | "Kantor" | "Gudang" | "Tanah";
  bedrooms: number;
  bathrooms: number;
  area_sqm: number;
  land_area_sqm?: number | null;
  address: string;
  district: string;
  city: string;
  specs?: ListingSpecs | null;
  is_private?: boolean;
  co_broking_enabled?: boolean;
  co_broking_commission?: number | null;
  latitude: number;
  longitude: number;
  images: string[];
  amenities: string[];
  is_available: boolean;
  approval_status?: ApprovalStatus;
  rejection_reason?: string | null;
  owner_id?: string | null;
  owner_email?: string | null;
  agent_name: string;
  agent_phone: string;
  created_at?: string | Date;
  updated_at?: string | Date;
}

export interface ListingFilters {
  query?: string;
  property_type?: string;
  transaction_type?: TransactionType;
  city?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  verification_tier?: VerificationTier;
}

export interface BoundsFilter {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface AmenityPOI {
  id: string;
  name: string;
  category: "TRANSPORT" | "EDUCATION" | "HEALTH" | "WORSHIP" | "SHOPPING";
  categoryLabel: string;
  distanceMeter: number;
  distanceFormatted: string;
  durationFormatted: string;
  latitude: number;
  longitude: number;
  icon: string;
  color: string;
  note?: string;
}

