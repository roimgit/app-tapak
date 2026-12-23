import { prisma } from "../../config/prisma";
import { ListingItem, ListingFilters, BoundsFilter } from "../../types";
import { AmenityCategory, LeadType, Prisma, TransactionType, VerificationTier } from "@prisma/client";
import { SessionUser, isAdminRole } from "../auth/auth.session";

const MAX_LISTING_LIMIT = 50;
const LISTINGS_CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const listingsCache = new Map<string, CacheEntry<ListingItem[]>>();
const inflightListings = new Map<string, Promise<ListingItem[]>>();
let categoryCountsCache: CacheEntry<Record<string, number>> | null = null;

export function invalidateListingsCache(): void {
  listingsCache.clear();
  categoryCountsCache = null;
}

function buildListingsCacheKey(filters?: ListingFilters, bounds?: BoundsFilter): string {
  return JSON.stringify({
    q: filters?.query || "",
    t: filters?.property_type || "",
    c: filters?.city || "",
    tx: filters?.transaction_type || "",
    vr: filters?.verification_tier || "",
    bd: filters?.bedrooms ?? null,
    min: filters?.min_price ?? null,
    max: filters?.max_price ?? null,
    b: bounds
      ? [
          bounds.minLat.toFixed(4),
          bounds.minLng.toFixed(4),
          bounds.maxLat.toFixed(4),
          bounds.maxLng.toFixed(4),
        ]
      : null,
  });
}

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

export function mapDatabaseRecordToListingItem(record: any, slimCard = false): ListingItem {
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

function buildSpatialWhereConditions(
  filters: ListingFilters | undefined,
  bounds: BoundsFilter
): Prisma.Sql[] {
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
    conditions.push(Prisma.sql`city ILIKE ${`%${filters.city}%`}`);
  }
  if (filters?.transaction_type) {
    conditions.push(
      Prisma.sql`transaction_type = ${filters.transaction_type}::tapak."TransactionType"`
    );
  }
  if (filters?.verification_tier) {
    conditions.push(
      Prisma.sql`verification_tier = ${filters.verification_tier}::tapak."VerificationTier"`
    );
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
    const pattern = `%${filters.query}%`;
    conditions.push(
      Prisma.sql`(title ILIKE ${pattern} OR city ILIKE ${pattern} OR district ILIKE ${pattern} OR address ILIKE ${pattern})`
    );
  }
  return conditions;
}

async function queryListingsFromDb(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): Promise<ListingItem[]> {
  if (bounds) {
    const conditions = buildSpatialWhereConditions(filters, bounds);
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
      FROM tapak.listings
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
}

export async function getListingsService(
  filters?: ListingFilters,
  bounds?: BoundsFilter
): Promise<ListingItem[]> {
  const key = buildListingsCacheKey(filters, bounds);
  const cached = listingsCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const inflight = inflightListings.get(key);
  if (inflight) {
    return inflight;
  }

  const promise = queryListingsFromDb(filters, bounds)
    .then((items) => {
      if (listingsCache.size >= MAX_CACHE_ENTRIES) {
        const firstKey = listingsCache.keys().next().value;
        if (firstKey !== undefined) listingsCache.delete(firstKey);
      }
      listingsCache.set(key, { data: items, expiresAt: Date.now() + LISTINGS_CACHE_TTL_MS });
      return items;
    })
    .finally(() => {
      inflightListings.delete(key);
    });

  inflightListings.set(key, promise);
  return promise;
}

export async function getListingBySlugService(slugOrId: string): Promise<ListingItem | null> {
  const item = await prisma.listing.findFirst({
    where: {
      OR: [{ slug: slugOrId }, { id: slugOrId }],
    },
    select: {
      ...SELECTIVE_LISTING_DETAIL_FIELDS,
      nearby_amenities: true,
    },
  });
  return item ? mapDatabaseRecordToListingItem(item, false) : null;
}

const VALID_AMENITY_CATEGORIES: Record<string, AmenityCategory> = {
  TRANSPORT: AmenityCategory.TRANSPORT,
  EDUCATION: AmenityCategory.EDUCATION,
  HEALTH: AmenityCategory.HEALTH,
  WORSHIP: AmenityCategory.WORSHIP,
  SHOPPING: AmenityCategory.SHOPPING,
};

function buildSlug(title: string): string {
  const cleanBase = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${cleanBase || "properti"}-${suffix}`;
}

export async function createListingService(data: any): Promise<ListingItem> {
  const numLat = Number(data.latitude);
  const numLng = Number(data.longitude);
  const slug = buildSlug(data.title);

  return prisma.$transaction(async (tx) => {
    const created = await tx.listing.create({
      data: {
        title: String(data.title).trim(),
        slug,
        description:
          data.description ||
          `Unit ${data.title} berlokasi strategis di kawasan ${data.district}, ${data.city}.`,
        price: Number(data.price),
        deposit: data.deposit ? Number(data.deposit) : null,
        maintenance_fee: data.maintenance_fee ? Number(data.maintenance_fee) : null,
        utility_estimate: data.utility_estimate ? Number(data.utility_estimate) : null,
        verification_tier: (data.verification_tier || "SILVER") as VerificationTier,
        transaction_type: (data.transaction_type || "DISEWAKAN") as TransactionType,
        certificate_type: data.certificate_type ?? null,
        price_status: data.price_status ?? null,
        payment_methods: Array.isArray(data.payment_methods) ? data.payment_methods : [],
        property_type: String(data.property_type),
        bedrooms: Math.max(0, Number(data.bedrooms) ?? 1),
        bathrooms: Math.max(0, Number(data.bathrooms) ?? 1),
        area_sqm: Number(data.area_sqm) || 36,
        land_area_sqm: data.land_area_sqm ? Number(data.land_area_sqm) : null,
        address: String(data.address).trim(),
        district: String(data.district).trim(),
        city: String(data.city).trim(),
        latitude: numLat,
        longitude: numLng,
        images: Array.isArray(data.images) ? data.images : [],
        amenities: Array.isArray(data.amenities) ? data.amenities : [],
        specs: data.specs ?? undefined,
        is_private: Boolean(data.is_private),
        co_broking_enabled: Boolean(data.co_broking_enabled),
        co_broking_commission: data.co_broking_commission
          ? Number(data.co_broking_commission)
          : null,
        is_available: false,
        approval_status: "PENDING",
        rejection_reason: null,
        owner_id: data.owner_id ? String(data.owner_id) : undefined,
        owner_email: data.owner_email ? String(data.owner_email).trim().toLowerCase() : null,
        agent_name: String(data.agent_name || "Mitra Pemilik Tapak").trim(),
        agent_phone: String(data.agent_phone || "6281234567890").trim(),
      },
    });

    await tx.$executeRaw`
      UPDATE tapak.listings
      SET location = ST_SetSRID(ST_MakePoint(${numLng}, ${numLat}), 4326)
      WHERE id = ${created.id}
    `;

    const nearby = Array.isArray(data.nearby_amenities) ? data.nearby_amenities : [];
    const amenitiesData = nearby
      .filter((a: any) => a?.name && a?.category)
      .map((a: any) => ({
        listing_id: created.id,
        category: VALID_AMENITY_CATEGORIES[a.category] || AmenityCategory.TRANSPORT,
        name: String(a.name),
        distance: String(a.distance || a.distanceFormatted || "500 m"),
        duration: String(a.duration || a.durationFormatted || "6 menit jalan kaki"),
        latitude: Number(a.latitude || numLat),
        longitude: Number(a.longitude || numLng),
      }));

    if (amenitiesData.length > 0) {
      await tx.nearbyAmenity.createMany({ data: amenitiesData });
    }

    invalidateListingsCache();
    return mapDatabaseRecordToListingItem(created, false);
  });
}

function assertListingOwnership(
  listing: { owner_id: string | null; owner_email: string | null },
  authUser: SessionUser
): boolean {
  if (isAdminRole(authUser.role)) return true;
  if (listing.owner_id && listing.owner_id === authUser.id) return true;
  if (listing.owner_email && listing.owner_email.toLowerCase() === authUser.email.toLowerCase()) {
    return true;
  }
  return false;
}

export async function updateListingService(
  id: string,
  data: any,
  authUser: SessionUser
): Promise<{ listing: ListingItem; staged: boolean }> {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true, owner_id: true, owner_email: true, approval_status: true, specs: true },
  });
  if (!existing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }
  if (!assertListingOwnership(existing, authUser)) {
    throw Object.assign(new Error("Anda tidak memiliki izin mengubah listing ini."), { status: 403 });
  }

  const isStagedUpdate = existing.approval_status === "APPROVED" && !isAdminRole(authUser.role);
  if (isStagedUpdate) {
    const existingSpecs =
      existing.specs && typeof existing.specs === "object" && !Array.isArray(existing.specs)
        ? (existing.specs as Record<string, unknown>)
        : {};
    const updated = await prisma.listing.update({
      where: { id },
      data: {
        specs: {
          ...existingSpecs,
          has_pending_update: true,
          pending_update: {
            title: data.title,
            description: data.description,
            price: data.price !== undefined ? Number(data.price) : undefined,
            address: data.address,
            district: data.district,
            city: data.city,
            images: data.images,
            amenities: data.amenities,
          },
        } as any,
      },
      select: SELECTIVE_LISTING_DETAIL_FIELDS,
    });
    invalidateListingsCache();
    return { listing: mapDatabaseRecordToListingItem(updated, false), staged: true };
  }

  const numLat = data.latitude !== undefined ? Number(data.latitude) : undefined;
  const numLng = data.longitude !== undefined ? Number(data.longitude) : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.listing.update({
      where: { id },
      data: {
        ...(data.title && { title: String(data.title).trim() }),
        ...(data.description !== undefined && { description: String(data.description) }),
        ...(data.price !== undefined && { price: Number(data.price) }),
        ...(data.deposit !== undefined && { deposit: data.deposit ? Number(data.deposit) : null }),
        ...(data.maintenance_fee !== undefined && {
          maintenance_fee: data.maintenance_fee ? Number(data.maintenance_fee) : null,
        }),
        ...(data.utility_estimate !== undefined && {
          utility_estimate: data.utility_estimate ? Number(data.utility_estimate) : null,
        }),
        ...(data.property_type && { property_type: String(data.property_type) }),
        ...(data.transaction_type && { transaction_type: data.transaction_type as TransactionType }),
        ...(data.bedrooms !== undefined && { bedrooms: Math.max(0, Number(data.bedrooms)) }),
        ...(data.bathrooms !== undefined && { bathrooms: Math.max(0, Number(data.bathrooms)) }),
        ...(data.area_sqm !== undefined && { area_sqm: Number(data.area_sqm) }),
        ...(data.land_area_sqm !== undefined && {
          land_area_sqm: data.land_area_sqm ? Number(data.land_area_sqm) : null,
        }),
        ...(data.address && { address: String(data.address).trim() }),
        ...(data.district && { district: String(data.district).trim() }),
        ...(data.city && { city: String(data.city).trim() }),
        ...(numLat !== undefined && { latitude: numLat }),
        ...(numLng !== undefined && { longitude: numLng }),
        ...(Array.isArray(data.images) && { images: data.images }),
        ...(Array.isArray(data.amenities) && { amenities: data.amenities }),
        ...(data.specs !== undefined && { specs: data.specs }),
        ...(existing.approval_status === "REJECTED" && {
          approval_status: "PENDING",
          rejection_reason: null,
        }),
      },
      select: SELECTIVE_LISTING_DETAIL_FIELDS,
    });

    if (numLat !== undefined && numLng !== undefined) {
      await tx.$executeRaw`
        UPDATE tapak.listings
        SET location = ST_SetSRID(ST_MakePoint(${numLng}, ${numLat}), 4326)
        WHERE id = ${id}
      `;
    }
    return row;
  });

  invalidateListingsCache();
  return { listing: mapDatabaseRecordToListingItem(updated, false), staged: false };
}

export async function toggleListingAvailabilityService(
  id: string,
  isAvailable: boolean,
  authUser: SessionUser
): Promise<ListingItem> {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true, owner_id: true, owner_email: true },
  });
  if (!existing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }
  if (!assertListingOwnership(existing, authUser)) {
    throw Object.assign(new Error("Anda tidak memiliki izin mengubah status listing ini."), {
      status: 403,
    });
  }

  const updated = await prisma.listing.update({
    where: { id },
    data: { is_available: isAvailable },
    select: SELECTIVE_LISTING_CARD_FIELDS,
  });
  invalidateListingsCache();
  return mapDatabaseRecordToListingItem(updated, true);
}

export async function deleteListingService(id: string, authUser: SessionUser): Promise<void> {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: { id: true, owner_id: true, owner_email: true },
  });
  if (!existing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }
  if (!assertListingOwnership(existing, authUser)) {
    throw Object.assign(new Error("Anda tidak memiliki izin menghapus listing ini."), {
      status: 403,
    });
  }
  await prisma.listing.delete({ where: { id } });
  invalidateListingsCache();
}

export async function recordListingViewService(
  listingId: string,
  viewerKey?: string
): Promise<void> {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true },
  });
  if (!listing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }

  if (viewerKey) {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const recent = await prisma.listingView.findFirst({
      where: {
        listing_id: listingId,
        viewer_key: viewerKey,
        viewed_at: { gte: fiveMinAgo },
      },
      select: { id: true },
    });
    if (recent) return;
  }

  await prisma.listingView.create({
    data: {
      listing_id: listingId,
      viewer_key: viewerKey ?? null,
    },
  });
}

export async function recordListingLeadService(
  listingId: string,
  input: {
    lead_type?: LeadType;
    sender_name?: string;
    sender_phone?: string;
    message?: string;
    tag?: string;
    visit_date?: string;
  }
) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, title: true, owner_id: true, owner_email: true },
  });
  if (!listing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }

  const leadType = input.lead_type || LeadType.WHATSAPP_CLICK;
  const defaultTag =
    leadType === LeadType.VISIT_SCHEDULE ? "#JadwalSurvei" : "#Inquiry";
  const defaultMessage =
    leadType === LeadType.VISIT_SCHEDULE
      ? `Permintaan jadwal survei lokasi untuk unit ${listing.title}.`
      : `Menghubungi agen via WhatsApp terkait unit ${listing.title}.`;

  return prisma.leadInquiry.create({
    data: {
      listing_id: listing.id,
      owner_id: listing.owner_id,
      owner_email: listing.owner_email,
      lead_type: leadType,
      sender_name: input.sender_name?.trim() || "Pengunjung Tapak",
      sender_phone: input.sender_phone?.trim() || null,
      message: input.message?.trim() || defaultMessage,
      tag: input.tag?.trim() || defaultTag,
      visit_date: input.visit_date ? new Date(input.visit_date) : null,
      status: leadType === LeadType.VISIT_SCHEDULE ? "SCHEDULED" : "UNREAD",
    },
  });
}

export async function getCategoryCountsService(): Promise<Record<string, number>> {
  if (categoryCountsCache && categoryCountsCache.expiresAt > Date.now()) {
    return categoryCountsCache.data;
  }

  const counts: Record<string, number> = {};
  for (const cat of ALL_PROPERTY_CATEGORIES) {
    counts[cat] = 0;
  }

  const groups = await prisma.listing.groupBy({
    by: ["property_type"],
    _count: { id: true },
    where: { is_available: true, approval_status: "APPROVED" },
  });

  for (const g of groups) {
    if (g.property_type && g.property_type in counts) {
      counts[g.property_type] = g._count.id;
    }
  }

  categoryCountsCache = { data: counts, expiresAt: Date.now() + LISTINGS_CACHE_TTL_MS };
  return counts;
}
