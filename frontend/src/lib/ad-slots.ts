export type AdSlotType = "BILLBOARD_HOME" | "PROMO_POPUP" | "SIDE_BANNER";

export interface DurationRate {
  days: number;
  label: string;
  priceRupiah: number;
  isExclusiveSolo?: boolean;
}

export interface AdSlotDefinition {
  type: AdSlotType;
  name: string;
  description: string;
  dimensionLabel: string;
  maxRotationSlots: number;
  isOpen: boolean;
  rates: DurationRate[];
}

export interface AdBookingData {
  id: string;
  slotType: AdSlotType;
  ownerEmail: string;
  ownerName: string;
  title: string;
  tag?: string;
  subtitle?: string;
  imageUrl: string;
  targetUrl: string;
  ctaText: string;
  startDate: string;
  endDate: string;
  paymentSource: "PAID" | "PACKAGE_INCLUDED";
  amountPaid: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
  rejectionNote?: string | null;
  isActive: boolean;
  isExclusive?: boolean;
  sidePosition?: "LEFT" | "RIGHT" | "BOTH";
  createdAt: string;
}
