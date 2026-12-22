// Store & Helper untuk Testimoni Properti Terverifikasi & Konfigurasi Promo Hadiah Ulasan

export interface TestimonialItem {
  id: string;
  property_id: string;
  property_slug: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  transaction_type: "SEWA" | "BELI";
  rating: number; // 1 - 5
  aspect_ratings: {
    accuracy: number;        // Kesesuaian fisik & legalitas
    cost_transparency: number; // Transparansi IPL & biaya
    agent_service: number;   // Keramahan & kecepatan respon agen
  };
  comment: string;
  reward_claimed?: string;  // Contoh: "Voucher Belanja Rp 250.000"
  voucher_code?: string;   // Contoh: "TAPAK-GIFT-8392"
  is_verified: boolean;    // Selalu true jika dikirim via scan QR transaksi agen
  stay_duration?: string;  // Contoh: "Penyewa 1 Tahun", "Pembeli Unit Baru"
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

// In-Memory Fallback Store (bertahan sepanjang lifecycle proses Node.js)
const GLOBAL_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "testi-001",
    property_id: "tap-001",
    property_slug: "the-pakubuwono-signature-3br-full-furnished",
    customer_name: "Hendrawan Kusuma",
    transaction_type: "SEWA",
    rating: 5,
    aspect_ratings: { accuracy: 5, cost_transparency: 5, agent_service: 5 },
    comment:
      "Proses sewa unit sangat transparan! Rincian IPL dan utilitas di awal persis sama dengan tagihan bulanan manajemen gedung. Agen sangat kooperatif saat serah terima kunci.",
    reward_claimed: "Voucher Belanja Furnitur Rp 250.000",
    voucher_code: "TAPAK-GIFT-9102",
    is_verified: true,
    stay_duration: "Penyewa Unit (Kontrak 1 Tahun)",
    created_at: "2026-03-12T10:30:00Z",
    helpful_count: 14,
  },
  {
    id: "testi-002",
    property_id: "tap-001",
    property_slug: "the-pakubuwono-signature-3br-full-furnished",
    customer_name: "Sarah Wijaya",
    transaction_type: "SEWA",
    rating: 5,
    aspect_ratings: { accuracy: 5, cost_transparency: 5, agent_service: 4 },
    comment:
      "Fasilitas private lift dan kebersihan unit sesuai foto inspeksi tim Tapak. Tidak ada biaya siluman saat tanda tangan kontrak. Sangat puas dengan layanan agen pendamping.",
    reward_claimed: "Bebas Iuran IPL 1 Bulan",
    voucher_code: "TAPAK-GIFT-4481",
    is_verified: true,
    stay_duration: "Penyewa Unit (Kontrak 2 Tahun)",
    created_at: "2026-02-18T14:15:00Z",
    helpful_count: 9,
  },
  {
    id: "testi-003",
    property_id: "tap-002",
    property_slug: "modern-minimalist-villa-sanur-tropical-sanctuary",
    customer_name: "Robert M. Carlson",
    transaction_type: "SEWA",
    rating: 5,
    aspect_ratings: { accuracy: 5, cost_transparency: 5, agent_service: 5 },
    comment:
      "Incredible tropical sanctuary. The swimming pool is crystal clear, high-speed WiFi works smoothly for remote working, and the electricity estimate provided by Tapak was very accurate.",
    reward_claimed: "Voucher Token Listrik Rp 150.000",
    voucher_code: "TAPAK-GIFT-3819",
    is_verified: true,
    stay_duration: "Penyewa Unit (Long Term)",
    created_at: "2026-03-01T09:20:00Z",
    helpful_count: 8,
  },
  {
    id: "testi-004",
    property_id: "tap-003",
    property_slug: "luxury-tropical-modern-house-citragarden-serpong",
    customer_name: "Budi Santoso",
    transaction_type: "BELI",
    rating: 5,
    aspect_ratings: { accuracy: 5, cost_transparency: 5, agent_service: 5 },
    comment:
      "Legalitas sertifikat SHM diperiksa tuntas bersama notaris rekanan Tapak. Tidak ada sengketa atau kendala balik nama. Reward voucher belanja langsung dikirim agen setelah transaksi selesai!",
    reward_claimed: "Cashback Biaya Administrasi Rp 500.000",
    voucher_code: "TAPAK-GIFT-7721",
    is_verified: true,
    stay_duration: "Pembeli Pemilik Baru (SHM)",
    created_at: "2026-01-20T11:45:00Z",
    helpful_count: 19,
  },
];

// Konfigurasi Promo Default per Properti
const GLOBAL_PROMOS: Map<string, ReviewPromoConfig> = new Map([
  [
    "tap-001",
    {
      property_id: "tap-001",
      reward_title: "Voucher Belanja Furnitur Rp 250.000",
      reward_description:
        "Dapatkan voucher belanja IKEA / Informa senilai Rp 250.000 langsung setelah memberikan ulasan pengalaman tinggal terverifikasi.",
      reward_terms: "Berlaku untuk penyewa aktif dengan minimal masa sewa 6 bulan.",
      voucher_prefix: "TAPAK-GIFT",
      is_active: true,
      updated_at: new Date().toISOString(),
    },
  ],
  [
    "default",
    {
      property_id: "default",
      reward_title: "Voucher Belanja / Furnitur Rp 250.000",
      reward_description:
        "Klaim voucher belanja atau potongan iuran setelah mengisi ulasan jujur transaksi Anda bersama agen terverifikasi.",
      reward_terms: "Klaim berlaku maksimal 14 hari setelah serah terima kunci/closing transaksi.",
      voucher_prefix: "TAPAK-PROMO",
      is_active: true,
      updated_at: new Date().toISOString(),
    },
  ],
]);

/**
 * Mengambil daftar testimoni untuk properti tertentu (berdasarkan ID atau Slug)
 */
export function getTestimonialsByProperty(propertyIdOrSlug: string): TestimonialItem[] {
  const clean = propertyIdOrSlug.trim().toLowerCase();
  return GLOBAL_TESTIMONIALS.filter(
    (t) =>
      t.property_id.toLowerCase() === clean ||
      t.property_slug.toLowerCase() === clean
  ).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/**
 * Menyimpan testimoni baru dari pelanggan terverifikasi scan QR
 */
export function createTestimonial(data: {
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
  stay_duration?: string;
}): TestimonialItem {
  // Generate random voucher unique code
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const voucherCode = `TAPAK-GIFT-${randomDigits}`;

  const newTestimonial: TestimonialItem = {
    id: `testi-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    property_id: data.property_id,
    property_slug: data.property_slug,
    customer_name: data.customer_name.trim(),
    customer_phone: data.customer_phone?.trim(),
    customer_email: data.customer_email?.trim(),
    transaction_type: data.transaction_type,
    rating: Math.max(1, Math.min(5, Number(data.rating) || 5)),
    aspect_ratings: {
      accuracy: Math.max(1, Math.min(5, Number(data.aspect_ratings?.accuracy) || 5)),
      cost_transparency: Math.max(1, Math.min(5, Number(data.aspect_ratings?.cost_transparency) || 5)),
      agent_service: Math.max(1, Math.min(5, Number(data.aspect_ratings?.agent_service) || 5)),
    },
    comment: data.comment.trim(),
    reward_claimed: data.reward_claimed || "Voucher Belanja Rp 250.000",
    voucher_code: voucherCode,
    is_verified: true, // Datang dari alur scan QR agen
    stay_duration: data.stay_duration || (data.transaction_type === "SEWA" ? "Penyewa Terverifikasi" : "Pembeli Terverifikasi"),
    created_at: new Date().toISOString(),
    helpful_count: 0,
  };

  // Simpan ke array global in-memory
  GLOBAL_TESTIMONIALS.unshift(newTestimonial);

  return newTestimonial;
}

/**
 * Mengambil konfigurasi promo reward ulasan untuk properti tertentu
 */
export function getPropertyPromoConfig(propertyId: string): ReviewPromoConfig {
  const existing = GLOBAL_PROMOS.get(propertyId);
  if (existing) return existing;

  const defaultPromo = GLOBAL_PROMOS.get("default")!;
  return {
    ...defaultPromo,
    property_id: propertyId,
  };
}

/**
 * Menyimpan / memperbarui konfigurasi promo reward yang diatur oleh agen
 */
export function savePropertyPromoConfig(
  propertyId: string,
  promo: Partial<ReviewPromoConfig>
): ReviewPromoConfig {
  const current = getPropertyPromoConfig(propertyId);
  const updated: ReviewPromoConfig = {
    ...current,
    ...promo,
    property_id: propertyId,
    updated_at: new Date().toISOString(),
  };

  GLOBAL_PROMOS.set(propertyId, updated);
  return updated;
}
