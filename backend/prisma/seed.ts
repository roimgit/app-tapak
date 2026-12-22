import { prisma } from "../src/config/prisma";
import {
  DEFAULT_AD_SLOT_CONFIGS,
  DEFAULT_AMENITY_OPTIONS,
  DEFAULT_PACKAGE_PLANS,
  DEFAULT_SITE_SETTINGS,
} from "../src/config/defaults";
import { SEED_ARTICLES, SEED_LISTINGS } from "./seed-data";

const SYSTEM_CATALOG_EMAIL = "catalog@tapak.id";

async function seedSystemCatalogUser(): Promise<string> {
  const user = await prisma.user.upsert({
    where: { email: SYSTEM_CATALOG_EMAIL },
    update: {
      name: "Katalog Resmi Tapak.",
      role: "OWNER",
      is_verified: true,
    },
    create: {
      email: SYSTEM_CATALOG_EMAIL,
      name: "Katalog Resmi Tapak.",
      phone: "6281234567890",
      role: "OWNER",
      is_verified: true,
    },
  });
  return user.id;
}

async function seedSiteSettings() {
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      data: DEFAULT_SITE_SETTINGS,
    },
  });
}

async function seedPackagePlans() {
  for (const plan of DEFAULT_PACKAGE_PLANS) {
    await prisma.packagePlan.upsert({
      where: { id: plan.id },
      update: {
        name: plan.name,
        standard_price: plan.standard_price,
        standard_period: plan.standard_period,
        standard_days: plan.standard_days,
        discount_price: plan.discount_price,
        discount_period: plan.discount_period,
        discount_days: plan.discount_days,
        quota_listing: plan.quota_listing,
        features: plan.features,
        recommended: plan.recommended,
        include_ad_slot: plan.include_ad_slot,
        ad_slot_type: plan.ad_slot_type,
        ad_duration_days: plan.ad_duration_days,
        is_active: plan.is_active,
        sort_order: plan.sort_order,
      },
      create: plan,
    });
  }
}

async function seedAdSlotConfigs() {
  for (const slot of DEFAULT_AD_SLOT_CONFIGS) {
    await prisma.adSlotConfig.upsert({
      where: { slot_type: slot.slot_type },
      update: {
        name: slot.name,
        description: slot.description,
        dimension_label: slot.dimension_label,
        max_rotation_slots: slot.max_rotation_slots,
        price_per_day: slot.price_per_day,
        rates: slot.rates,
        is_active: slot.is_active,
      },
      create: slot,
    });
  }
}

async function seedAmenityOptions() {
  for (const opt of DEFAULT_AMENITY_OPTIONS) {
    await prisma.amenityOption.upsert({
      where: { id: opt.id },
      update: {
        name: opt.name,
        category: opt.category,
        icon_key: opt.icon_key,
        is_default: opt.is_default,
        is_active: true,
      },
      create: {
        ...opt,
        is_active: true,
      },
    });
  }
}

async function seedArticles() {
  for (const art of SEED_ARTICLES) {
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: {
        title: art.title,
        excerpt: art.excerpt,
        content: art.content,
        category: art.category,
        tags: art.tags,
        image: art.image,
        secondary_image: art.secondary_image ?? null,
        author_name: art.author_name,
        author_avatar: art.author_avatar,
        author_role: art.author_role,
        author_bio: art.author_bio,
        published_at: art.published_at,
        read_time: art.read_time,
        is_featured: art.is_featured,
        is_published: true,
      },
      create: {
        ...art,
        secondary_image: art.secondary_image ?? null,
        is_published: true,
      },
    });
  }
}

async function seedCatalogListings(catalogOwnerId: string) {
  for (const item of SEED_LISTINGS) {
    await prisma.listing.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        price: item.price,
        deposit: item.deposit,
        maintenance_fee: item.maintenance_fee,
        utility_estimate: item.utility_estimate,
        verification_tier: item.verification_tier,
        transaction_type: item.transaction_type,
        certificate_type: item.certificate_type ?? null,
        price_status: item.price_status ?? null,
        payment_methods: item.payment_methods ?? [],
        property_type: item.property_type,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        area_sqm: item.area_sqm,
        land_area_sqm: item.land_area_sqm ?? null,
        address: item.address,
        district: item.district,
        city: item.city,
        specs: (item.specs as any) ?? undefined,
        is_private: Boolean(item.is_private),
        co_broking_enabled: Boolean(item.co_broking_enabled),
        co_broking_commission: item.co_broking_commission ?? null,
        latitude: item.latitude,
        longitude: item.longitude,
        images: item.images,
        amenities: item.amenities,
        is_available: true,
        approval_status: "APPROVED",
        owner_id: catalogOwnerId,
        owner_email: SYSTEM_CATALOG_EMAIL,
        agent_name: item.agent_name,
        agent_phone: item.agent_phone,
      },
      create: {
        id: item.id,
        title: item.title,
        slug: item.slug,
        description: item.description,
        price: item.price,
        deposit: item.deposit,
        maintenance_fee: item.maintenance_fee,
        utility_estimate: item.utility_estimate,
        verification_tier: item.verification_tier,
        transaction_type: item.transaction_type,
        certificate_type: item.certificate_type ?? null,
        price_status: item.price_status ?? null,
        payment_methods: item.payment_methods ?? [],
        property_type: item.property_type,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        area_sqm: item.area_sqm,
        land_area_sqm: item.land_area_sqm ?? null,
        address: item.address,
        district: item.district,
        city: item.city,
        specs: (item.specs as any) ?? undefined,
        is_private: Boolean(item.is_private),
        co_broking_enabled: Boolean(item.co_broking_enabled),
        co_broking_commission: item.co_broking_commission ?? null,
        latitude: item.latitude,
        longitude: item.longitude,
        images: item.images,
        amenities: item.amenities,
        is_available: true,
        approval_status: "APPROVED",
        owner_id: catalogOwnerId,
        owner_email: SYSTEM_CATALOG_EMAIL,
        agent_name: item.agent_name,
        agent_phone: item.agent_phone,
      },
    });

    await prisma.$executeRaw`
      UPDATE tapak.listings
      SET location = ST_SetSRID(ST_MakePoint(${item.longitude}, ${item.latitude}), 4326)
      WHERE slug = ${item.slug}
    `;

    const existingAmenitiesCount = await prisma.nearbyAmenity.count({
      where: { listing: { slug: item.slug } },
    });
    if (existingAmenitiesCount === 0 && item.nearby.length > 0) {
      const dbListing = await prisma.listing.findUnique({
        where: { slug: item.slug },
        select: { id: true },
      });
      if (dbListing) {
        await prisma.nearbyAmenity.createMany({
          data: item.nearby.map((n) => ({
            listing_id: dbListing.id,
            category: n.category,
            name: n.name,
            distance: n.distance,
            duration: n.duration,
            latitude: item.latitude + n.dLat,
            longitude: item.longitude + n.dLng,
          })),
        });
      }
    }
  }

  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS listings_location_gist_idx ON tapak.listings USING GIST (location)`
  );
}

async function main() {
  console.log("[Seed] Memulai seeding basis data Tapak (idempoten)...");
  const catalogOwnerId = await seedSystemCatalogUser();
  await seedSiteSettings();
  await seedPackagePlans();
  await seedAdSlotConfigs();
  await seedAmenityOptions();
  await seedArticles();
  await seedCatalogListings(catalogOwnerId);
  console.log("[Seed] Seeding selesai. Akun owner baru tetap bersih (0 properti/leads/views/tagihan).");
}

main()
  .catch((err) => {
    console.error("[Seed] Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
