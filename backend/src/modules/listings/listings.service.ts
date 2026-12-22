import { prisma } from "../../config/prisma";
import { ListingItem, ListingFilters, BoundsFilter } from "../../types";
import { AmenityCategory, Prisma, TransactionType, VerificationTier } from "@prisma/client";
import { BACKEND_MOCK_LISTINGS } from "../../data/mock-listings";

const MAX_LISTING_LIMIT = 50;

const ALL_PROPERTY_CATEGORIES = [
  "Apartemen",
  "Rumah",
  "Kost",
  "Vila",
  "Ruko",
  "Kantor",
  "Gudang",
  "Tanah",
] as const;

// Field ramping untuk daftar kartu & pin peta (No Over-fetching: tanpa description, specs, amenities, dan tanpa array images penuh)
const SELECTIVE_LISTING_CARD_FIELDS = {
  id: true,
  title: true,
  slug: true,
  price: true,
  deposit: true,
  maintenance_fee: true,
  utility_estimate: true,
  verification_tier: true,
  transaction_type: true,
  certificate_type: true,
  price_status: true,
  property_type: true,
  bedrooms: true,
  bathrooms: true,
  area_sqm: true,
  land_area_sqm: true,
  address: true,
  district: true,
  city: true,
  is_private: true,
  latitude: true,
  longitude: true,
  images: true,
  is_available: true,
  approval_status: true,
  agent_name: true,
  agent_phone: true,
  created_at: true,
  updated_at: true,
} as const;

// Field lengkap khusus halaman detail properti (GET /listings/:slug)
const SELECTIVE_LISTING_DETAIL_FIELDS = {
  ...SELECTIVE_LISTING_CARD_FIELDS,
  description: true,
  payment_methods: true,
  specs: true,
  co_broking_enabled: true,
  co_broking_commission: true,
  amenities: true,
  rejection_reason: true,
  owner_id: true,
  owner_email: true,
} as const;

export function mapDatabaseRecordToListingItem(
  record: any,
  slimCard = false
): ListingItem {
  const images = Array.isArray(record.images) ? record.images : [];
  return {
    ...record,
    description: slimCard ? "" : record.description ?? "",
    price: Number(record.price) || 0,
    deposit: record.deposit ? Number(record.deposit) : 0,
    maintenance_fee: record.maintenance_fee ? Number(record.maintenance_fee) : 0,
    utility_estimate: record.utility_estimate ? Number(record.utility_estimate) : 0,
    co_broking_commission: record.co_broking_commission
      ? Number(record.co_broking_commission)
      : undefined,
    property_type: record.property_type as ListingItem["property_type"],
    verification_tier: record.verification_tier as ListingItem["verification_tier"],
    transaction_type: record.transaction_type as ListingItem["transaction_type"],
    certificate_type: record.certificate_type as ListingItem["certificate_type"],
    price_status: record.price_status as ListingItem["price_status"],
    payment_methods: slimCard
      ? []
      : ((record.payment_methods || []) as ListingItem["payment_methods"]),
    specs: slimCard ? undefined : ((record.specs || undefined) as ListingItem["specs"]),
    images: slimCard ? images.slice(0, 1) : images,
    amenities: slimCard ? [] : Array.isArray(record.amenities) ? record.amenities : [],
    approval_status: (record.approval_status as ListingItem["approval_status"]) || "APPROVED",
    rejection_reason: record.rejection_reason ?? null,
    owner_id: record.owner_id ?? null,
    owner_email: record.owner_email ?? null,
  };
}

function filterMockListings(
  items: ListingItem[],
  filters?: ListingFilters,
  bounds?: BoundsFilter
): ListingItem[] {
  return items
    .filter((item) => {
      if (!item.is_available || (item.approval_status && item.approval_status !== "APPROVED")) {
        return false;
      }
      if (bounds) {
        if (
          item.latitude < bounds.minLat ||
          item.latitude > bounds.maxLat ||
          item.longitude < bounds.minLng ||
          item.longitude > bounds.maxLng
        ) {
          return false;
        }
      }
      if (filters?.property_type && filters.property_type !== "Semua") {
        if (item.property_type.toLowerCase() !== filters.property_type.toLowerCase()) {
          return false;
        }
      }
      if (filters?.transaction_type && item.transaction_type !== filters.transaction_type) {
        return false;
      }
      if (filters?.verification_tier && item.verification_tier !== filters.verification_tier) {
        return false;
      }
      if (filters?.city) {
        const cityQ = filters.city.toLowerCase();
        if (!item.city.toLowerCase().includes(cityQ)) return false;
      }
      if (filters?.bedrooms !== undefined && item.bedrooms < filters.bedrooms) {
        return false;
      }
      if (filters?.min_price !== undefined && item.price < filters.min_price) {
        return false;
      }
      if (filters?.max_price !== undefined && item.price > filters.max_price) {
        return false;
      }
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        const hit =
          item.title.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.district.toLowerCase().includes(q) ||
          item.address.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    })
    .slice(0, MAX_LISTING_LIMIT)
    .map((item) => mapDatabaseRecordToListingItem(item, true));
}

export async function getListingsService(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): Promise<ListingItem[]> {
  try {
    if (bounds) {
      const conditions: Prisma.Sql[] = [
        Prisma.sql`is_available = true`,
        Prisma.sql`approval_status = 'APPROVED'`,
        Prisma.sql`location IS NOT NULL`,
        Prisma.sql`ST_Contains(
          ST_MakeEnvelope(${bounds.minLng}, ${bounds.minLat}, ${bounds.maxLng}, ${bounds.maxLat}, 4326),
          location
        )`,
      ];

      if (filters?.property_type && filters.property_type !== "Semua") {
        conditions.push(Prisma.sql`property_type = ${filters.property_type}`);
      }
      if (filters?.city) {
        const cityPattern = `%${filters.city}%`;
        conditions.push(Prisma.sql`city ILIKE ${cityPattern}`);
      }
      if (filters?.transaction_type) {
        conditions.push(Prisma.sql`transaction_type = ${filters.transaction_type}::"TransactionType"`);
      }
      if (filters?.verification_tier) {
        conditions.push(Prisma.sql`verification_tier = ${filters.verification_tier}::"VerificationTier"`);
      }
      if (filters?.bedrooms !== undefined) {
        conditions.push(Prisma.sql`bedrooms >= ${filters.bedrooms}`);
      }
      if (filters?.min_price !== undefined) {
        conditions.push(Prisma.sql`price >= ${filters.min_price}`);
      }
      if (filters?.max_price !== undefined) {
        conditions.push(Prisma.sql`price <= ${filters.max_price}`);
      }
      if (filters?.query) {
        const searchPattern = `%${filters.query}%`;
        conditions.push(
          Prisma.sql`(title ILIKE ${searchPattern} OR city ILIKE ${searchPattern} OR district ILIKE ${searchPattern} OR address ILIKE ${searchPattern})`
        );
      }

      const rawResults = await prisma.$queryRaw<any[]>`
        SELECT
          id, title, slug,
          price::float as price,
          deposit::float as deposit,
          maintenance_fee::float as maintenance_fee,
          utility_estimate::float as utility_estimate,
          verification_tier, transaction_type, certificate_type, price_status,
          property_type, bedrooms, bathrooms,
          area_sqm, land_area_sqm, address, district, city,
          is_private, latitude, longitude, images[1:1] as images,
          is_available, approval_status,
          agent_name, agent_phone, created_at, updated_at
        FROM listings
        WHERE ${Prisma.join(conditions, " AND ")}
        ORDER BY created_at DESC
        LIMIT ${MAX_LISTING_LIMIT}
      `;

      return (rawResults || []).map((row) => mapDatabaseRecordToListingItem(row, true));
    }

    const dbListings = await prisma.listing.findMany({
      where: {
        is_available: true,
        approval_status: "APPROVED",
        ...(filters?.query && {
          OR: [
            { title: { contains: filters.query, mode: "insensitive" } },
            { city: { contains: filters.query, mode: "insensitive" } },
            { district: { contains: filters.query, mode: "insensitive" } },
            { address: { contains: filters.query, mode: "insensitive" } },
          ],
        }),
        ...(filters?.city && { city: { contains: filters.city, mode: "insensitive" } }),
        ...(filters?.property_type &&
          filters.property_type !== "Semua" && { property_type: filters.property_type }),
        ...(filters?.transaction_type && { transaction_type: filters.transaction_type }),
        ...(filters?.verification_tier && { verification_tier: filters.verification_tier }),
        ...(filters?.bedrooms !== undefined && { bedrooms: { gte: filters.bedrooms } }),
        ...(filters?.max_price !== undefined && { price: { lte: filters.max_price } }),
        ...(filters?.min_price !== undefined && { price: { gte: filters.min_price } }),
      },
      select: SELECTIVE_LISTING_CARD_FIELDS,
      take: MAX_LISTING_LIMIT,
      orderBy: { created_at: "desc" },
    });

    return dbListings.map((row) => mapDatabaseRecordToListingItem(row, true));
  } catch {
    console.warn("[ListingsService] Database unreachable, beralih ke fallback data mock properti.");
    return filterMockListings(BACKEND_MOCK_LISTINGS, filters, bounds);
  }
}

export async function getListingBySlugService(slug: string): Promise<ListingItem | null> {
  try {
    const item = await prisma.listing.findUnique({
      where: { slug },
      select: SELECTIVE_LISTING_DETAIL_FIELDS,
    });
    return item ? mapDatabaseRecordToListingItem(item, false) : null;
  } catch {
    console.warn(`[ListingsService] Database unreachable untuk ${slug}, beralih ke fallback data mock.`);
    const found = BACKEND_MOCK_LISTINGS.find((l) => l.slug === slug || l.id === slug);
    return found || null;
  }
}

export async function createListingService(data: any): Promise<ListingItem> {
  const {
    title,
    description,
    price,
    deposit,
    maintenance_fee,
    utility_estimate,
    verification_tier = "SILVER",
    transaction_type = "DISEWAKAN",
    certificate_type,
    price_status,
    payment_methods = [],
    property_type,
    bedrooms = 1,
    bathrooms = 1,
    area_sqm = 36,
    land_area_sqm,
    address,
    district,
    city,
    latitude,
    longitude,
    images = [],
    amenities = [],
    agent_name = "Mitra Pemilik Tapak",
    agent_phone = "6281234567890",
    nearby_amenities = [],
    specs,
    is_private = false,
    co_broking_enabled = false,
    co_broking_commission,
    owner_id,
    owner_email,
  } = data;

  const numLat = Number(latitude);
  const numLng = Number(longitude);

  const cleanBase = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const randomSuffix = Math.random().toString(36).substring(2, 7);
  const slug = `${cleanBase || "properti"}-${randomSuffix}`;

  return await prisma.$transaction(async (tx) => {
    const created = await tx.listing.create({
      data: {
        title: String(title).trim(),
        slug,
        description:
          description ||
          `Unit ${title} berlokasi strategis di kawasan ${district}, ${city}. Terawat dengan baik, berfasilitas lengkap, dan siap huni.`,
        price: Number(price),
        deposit: deposit ? Number(deposit) : null,
        maintenance_fee: maintenance_fee ? Number(maintenance_fee) : null,
        utility_estimate: utility_estimate ? Number(utility_estimate) : null,
        verification_tier: verification_tier as VerificationTier,
        transaction_type: transaction_type as TransactionType,
        certificate_type: certificate_type ?? null,
        price_status: price_status ?? null,
        payment_methods: Array.isArray(payment_methods) ? payment_methods : [],
        property_type: String(property_type),
        bedrooms: Math.max(1, Number(bedrooms) || 1),
        bathrooms: Math.max(1, Number(bathrooms) || 1),
        area_sqm: Number(area_sqm) || 36,
        land_area_sqm: land_area_sqm ? Number(land_area_sqm) : null,
        address: String(address).trim(),
        district: String(district).trim(),
        city: String(city).trim(),
        latitude: numLat,
        longitude: numLng,
        images:
          Array.isArray(images) && images.length > 0
            ? images
            : [
                "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&auto=format&fit=crop&q=80",
              ],
        amenities: Array.isArray(amenities) ? amenities : [],
        specs: specs ?? undefined,
        is_private: Boolean(is_private),
        co_broking_enabled: Boolean(co_broking_enabled),
        co_broking_commission: co_broking_commission ? Number(co_broking_commission) : null,
        is_available: false,
        approval_status: "PENDING",
        rejection_reason: null,
        owner_id: owner_id ? String(owner_id) : undefined,
        owner_email: owner_email ? String(owner_email).trim().toLowerCase() : null,
        agent_name: String(agent_name).trim(),
        agent_phone: String(agent_phone).trim(),
      },
    });

    await tx.$executeRaw`
      UPDATE listings
      SET location = ST_SetSRID(ST_MakePoint(${numLng}, ${numLat}), 4326)
      WHERE id = ${created.id}
    `;

    if (Array.isArray(nearby_amenities) && nearby_amenities.length > 0) {
      const validCategories: Record<string, AmenityCategory> = {
        TRANSPORT: AmenityCategory.TRANSPORT,
        EDUCATION: AmenityCategory.EDUCATION,
        HEALTH: AmenityCategory.HEALTH,
        WORSHIP: AmenityCategory.WORSHIP,
        SHOPPING: AmenityCategory.SHOPPING,
      };

      const amenitiesData = nearby_amenities
        .filter((a) => a && a.name && a.category)
        .map((a) => ({
          listing_id: created.id,
          category: validCategories[a.category] || AmenityCategory.TRANSPORT,
          name: String(a.name),
          distance: String(a.distance || a.distanceFormatted || "500 m"),
          duration: String(a.duration || a.durationFormatted || "6 menit jalan kaki"),
          latitude: Number(a.latitude || numLat),
          longitude: Number(a.longitude || numLng),
        }));

      if (amenitiesData.length > 0) {
        await tx.nearbyAmenity.createMany({
          data: amenitiesData,
        });
      }
    }

    return mapDatabaseRecordToListingItem(created, false);
  });
}

export async function getCategoryCountsService(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const cat of ALL_PROPERTY_CATEGORIES) {
    counts[cat] = 0;
  }

  try {
    const groups = await prisma.listing.groupBy({
      by: ["property_type"],
      _count: {
        id: true,
      },
      where: {
        is_available: true,
        approval_status: "APPROVED",
      },
    });

    for (const g of groups) {
      if (g.property_type && g.property_type in counts) {
        counts[g.property_type] = g._count.id;
      }
    }
  } catch {
    console.warn("[ListingsService] Database unreachable for category counts, beralih ke hitungan data mock.");
    BACKEND_MOCK_LISTINGS.forEach((item) => {
      if (item.property_type && item.property_type in counts) {
        counts[item.property_type]++;
      }
    });
  }

  return counts;
}
