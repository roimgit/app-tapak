import { prisma } from "../../config/prisma";

function mapTestimonial(t: any, slug: string) {
  return {
    id: t.id,
    property_id: t.listing_id,
    property_slug: slug,
    customer_name: t.customer_name,
    customer_phone: t.customer_phone ?? undefined,
    customer_email: t.customer_email ?? undefined,
    transaction_type: t.transaction_type === "BELI" ? "BELI" : "SEWA",
    rating: t.rating,
    aspect_ratings: {
      accuracy: t.accuracy_rating,
      cost_transparency: t.cost_transparency_rating,
      agent_service: t.agent_service_rating,
    },
    comment: t.comment,
    reward_claimed: t.reward_claimed ?? undefined,
    voucher_code: t.voucher_code ?? undefined,
    is_verified: Boolean(t.is_verified),
    stay_duration: t.stay_duration ?? undefined,
    created_at: new Date(t.created_at).toISOString(),
    helpful_count: t.helpful_count,
  };
}

export async function getTestimonialsService(listingIdOrSlug: string) {
  const listing = await prisma.listing.findFirst({
    where: { OR: [{ id: listingIdOrSlug }, { slug: listingIdOrSlug }] },
    select: { id: true, slug: true },
  });
  if (!listing) {
    return {
      testimonials: [],
      stats: {
        averageRating: 5.0,
        totalCount: 0,
        aspects: { accuracy: 5.0, cost_transparency: 5.0, agent_service: 5.0 },
      },
    };
  }

  const rows = await prisma.testimonial.findMany({
    where: { listing_id: listing.id },
    orderBy: { created_at: "desc" },
    take: 50,
  });

  const totalCount = rows.length;
  const avg = (getter: (r: any) => number) =>
    totalCount > 0
      ? Number((rows.reduce((sum, r) => sum + getter(r), 0) / totalCount).toFixed(1))
      : 5.0;

  return {
    testimonials: rows.map((r) => mapTestimonial(r, listing.slug)),
    stats: {
      averageRating: avg((r) => r.rating),
      totalCount,
      aspects: {
        accuracy: avg((r) => r.accuracy_rating),
        cost_transparency: avg((r) => r.cost_transparency_rating),
        agent_service: avg((r) => r.agent_service_rating),
      },
    },
  };
}

export async function createTestimonialService(listingIdOrSlug: string, body: any) {
  const listing = await prisma.listing.findFirst({
    where: { OR: [{ id: listingIdOrSlug }, { slug: listingIdOrSlug }] },
    select: { id: true, slug: true },
  });
  if (!listing) {
    throw Object.assign(new Error("Properti tidak ditemukan."), { status: 404 });
  }

  const promo = await prisma.reviewPromoConfig.findUnique({
    where: { listing_id: listing.id },
    select: { voucher_prefix: true, reward_title: true },
  });
  const prefix = promo?.voucher_prefix || "TAPAK-GIFT";
  const voucherCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  const clamp = (val: unknown) => Math.max(1, Math.min(5, Number(val) || 5));

  const created = await prisma.testimonial.create({
    data: {
      listing_id: listing.id,
      customer_name: String(body.customer_name).trim(),
      customer_phone: body.customer_phone ? String(body.customer_phone).trim() : null,
      customer_email: body.customer_email ? String(body.customer_email).trim() : null,
      transaction_type: body.transaction_type === "BELI" ? "BELI" : "SEWA",
      rating: clamp(body.rating),
      accuracy_rating: clamp(body.aspect_ratings?.accuracy),
      cost_transparency_rating: clamp(body.aspect_ratings?.cost_transparency),
      agent_service_rating: clamp(body.aspect_ratings?.agent_service),
      comment: String(body.comment).trim(),
      reward_claimed: body.reward_claimed || promo?.reward_title || null,
      voucher_code: voucherCode,
      is_verified: true,
      stay_duration:
        body.stay_duration ||
        (body.transaction_type === "BELI" ? "Pembeli Terverifikasi" : "Penyewa Terverifikasi"),
    },
  });

  return mapTestimonial(created, listing.slug);
}

export async function incrementTestimonialHelpfulService(testimonialId: string) {
  const updated = await prisma.testimonial.update({
    where: { id: testimonialId },
    data: { helpful_count: { increment: 1 } },
    select: { id: true, helpful_count: true },
  });
  return updated;
}

export async function getReviewPromoService(listingIdOrSlug: string) {
  const listing = await prisma.listing.findFirst({
    where: { OR: [{ id: listingIdOrSlug }, { slug: listingIdOrSlug }] },
    select: { id: true },
  });
  if (!listing) return null;

  const existing = await prisma.reviewPromoConfig.findUnique({
    where: { listing_id: listing.id },
  });
  if (existing) {
    return {
      property_id: existing.listing_id,
      reward_title: existing.reward_title,
      reward_description: existing.reward_description,
      reward_terms: existing.reward_terms,
      voucher_prefix: existing.voucher_prefix,
      is_active: existing.is_active,
      updated_at: existing.updated_at.toISOString(),
    };
  }
  return null;
}

export async function upsertReviewPromoService(listingId: string, body: any) {
  const saved = await prisma.reviewPromoConfig.upsert({
    where: { listing_id: listingId },
    update: {
      reward_title: String(body.reward_title || "Voucher Belanja Rp 250.000").trim(),
      reward_description: String(body.reward_description || "").trim(),
      reward_terms: String(body.reward_terms || "").trim(),
      voucher_prefix: String(body.voucher_prefix || "TAPAK-GIFT").trim(),
      is_active: body.is_active !== false,
    },
    create: {
      listing_id: listingId,
      reward_title: String(body.reward_title || "Voucher Belanja Rp 250.000").trim(),
      reward_description: String(body.reward_description || "").trim(),
      reward_terms: String(body.reward_terms || "").trim(),
      voucher_prefix: String(body.voucher_prefix || "TAPAK-GIFT").trim(),
      is_active: body.is_active !== false,
    },
  });

  return {
    property_id: saved.listing_id,
    reward_title: saved.reward_title,
    reward_description: saved.reward_description,
    reward_terms: saved.reward_terms,
    voucher_prefix: saved.voucher_prefix,
    is_active: saved.is_active,
    updated_at: saved.updated_at.toISOString(),
  };
}
