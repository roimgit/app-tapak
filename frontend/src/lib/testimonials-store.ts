export interface TestimonialItem {
  id: string;
  property_id: string;
  property_slug: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  transaction_type: "SEWA" | "BELI";
  rating: number;
  aspect_ratings: {
    accuracy: number;
    cost_transparency: number;
    agent_service: number;
  };
  comment: string;
  reward_claimed?: string;
  voucher_code?: string;
  is_verified: boolean;
  stay_duration?: string;
  created_at: string;
  helpful_count: number;
}

export interface ReviewPromoConfig {
  property_id: string;
  reward_title: string;
  reward_description: string;
  reward_terms: string;
  voucher_prefix: string;
  is_active: boolean;
  updated_at: string;
}
