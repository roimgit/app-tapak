import { prisma } from "../../config/prisma";
import { DEFAULT_SITE_SETTINGS } from "../../config/defaults";
import { hashPassword } from "../auth/auth.service";
import { invalidateListingsCache, mapDatabaseRecordToListingItem } from "../listings/listings.service";

const SELECTIVE_USER_FIELDS = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  is_verified: true,
  created_at: true,
  updated_at: true,
} as const;

const VALID_DEFAULT_LANGUAGES = new Set(["ID", "KOR", "ENG"]);

export async function getSiteSettingsService() {
  const row = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const stored =
    row?.data && typeof row.data === "object" && !Array.isArray(row.data)
      ? (row.data as Record<string, unknown>)
      : {};
  const merged = { ...DEFAULT_SITE_SETTINGS, ...stored };
  return {
    ...merged,
    defaultLanguage:
      typeof merged.defaultLanguage === "string" && VALID_DEFAULT_LANGUAGES.has(merged.defaultLanguage)
        ? merged.defaultLanguage
        : DEFAULT_SITE_SETTINGS.defaultLanguage,
  };
}

export async function updateSiteSettingsService(partial: Record<string, unknown>) {
  if (partial.defaultLanguage !== undefined) {
    if (typeof partial.defaultLanguage !== "string" || !VALID_DEFAULT_LANGUAGES.has(partial.defaultLanguage)) {
      throw Object.assign(
        new Error("Bahasa default harus salah satu dari ID, KOR, atau ENG."),
        { status: 400 }
      );
    }
  }
  const current = await getSiteSettingsService();
  const merged = { ...current, ...partial };
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: { data: merged as any },
    create: { id: "default", data: merged as any },
  });
  return merged;
}

export async function resetSiteSettingsService() {
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: { data: DEFAULT_SITE_SETTINGS as any },
    create: { id: "default", data: DEFAULT_SITE_SETTINGS as any },
  });
  return DEFAULT_SITE_SETTINGS;
}

export async function getAdminStatsService() {
  const [publicListingsCount, totalListingsCount, pendingListingsCount, totalUsersCount, pendingAdsCount] =
    await Promise.all([
      prisma.listing.count({ where: { approval_status: "APPROVED", is_available: true } }),
      prisma.listing.count(),
      prisma.listing.count({ where: { approval_status: "PENDING" } }),
      prisma.user.count(),
      prisma.adBooking.count({ where: { status: "PENDING" } }),
    ]);
  return {
    publicListingsCount,
    totalListingsCount,
    pendingListingsCount,
    totalUsersCount,
    pendingAdsCount,
  };
}

export async function listUsersService() {
  return prisma.user.findMany({
    select: SELECTIVE_USER_FIELDS,
    orderBy: { created_at: "desc" },
    take: 200,
  });
}

export async function createAdminUserService(input: {
  email: string;
  name?: string;
  phone?: string;
  role?: string;
  is_verified?: boolean;
}) {
  const cleanEmail = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    throw Object.assign(new Error("Email sudah terdaftar di sistem."), { status: 409 });
  }

  return prisma.user.create({
    data: {
      email: cleanEmail,
      name: input.name?.trim() || cleanEmail.split("@")[0],
      phone: input.phone?.trim() || null,
      role: input.role || "USER",
      is_verified: Boolean(input.is_verified),
      password_hash: hashPassword(Math.random().toString(36).slice(2) + Date.now()),
    },
    select: SELECTIVE_USER_FIELDS,
  });
}

export async function updateAdminUserService(input: {
  id: string;
  role?: string;
  is_verified?: boolean;
}) {
  const existing = await prisma.user.findUnique({
    where: { id: input.id },
    select: { id: true, email: true },
  });
  if (!existing) {
    throw Object.assign(new Error("Akun pengguna tidak ditemukan."), { status: 404 });
  }
  const primaryAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (primaryAdmin && existing.email.toLowerCase() === primaryAdmin && input.role && input.role !== "SUPER_ADMIN") {
    throw Object.assign(new Error("Hak akses Super Admin utama tidak dapat dicabut."), { status: 400 });
  }

  return prisma.user.update({
    where: { id: input.id },
    data: {
      ...(input.role !== undefined && { role: input.role }),
      ...(input.is_verified !== undefined && { is_verified: Boolean(input.is_verified) }),
    },
    select: SELECTIVE_USER_FIELDS,
  });
}

export async function deleteAdminUserService(id: string) {
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true },
  });
  if (!existing) {
    throw Object.assign(new Error("Akun pengguna tidak ditemukan."), { status: 404 });
  }
  const primaryAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (primaryAdmin && existing.email.toLowerCase() === primaryAdmin) {
    throw Object.assign(new Error("Akun Super Admin utama tidak dapat dihapus."), { status: 400 });
  }
  await prisma.user.delete({ where: { id } });
  return existing.email;
}

export async function getModerationListingsService(status?: string) {
  const where =
    status && status !== "ALL"
      ? status === "PENDING"
        ? {
            OR: [
              { approval_status: "PENDING" },
              { specs: { path: ["has_pending_update"], equals: true } },
            ],
          }
        : { approval_status: status }
      : undefined;

  const [rows, all, pending, approved, rejected] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy: { updated_at: "desc" },
      take: 100,
    }),
    prisma.listing.count(),
    prisma.listing.count({ where: { approval_status: "PENDING" } }),
    prisma.listing.count({ where: { approval_status: "APPROVED" } }),
    prisma.listing.count({ where: { approval_status: "REJECTED" } }),
  ]);

  return {
    data: rows.map((r) => mapDatabaseRecordToListingItem(r, false)),
    counts: { all, pending, approved, rejected },
  };
}

export async function moderateListingService(input: {
  id: string;
  action: "APPROVE" | "REJECT";
  rejection_reason?: string;
}) {
  const existing = await prisma.listing.findUnique({ where: { id: input.id } });
  if (!existing) {
    throw Object.assign(new Error("Listing tidak ditemukan."), { status: 404 });
  }

  const specs =
    existing.specs && typeof existing.specs === "object" && !Array.isArray(existing.specs)
      ? ({ ...existing.specs } as Record<string, any>)
      : {};
  const hasPendingUpdate = Boolean(specs.has_pending_update && specs.pending_update);
  const pendingUpdate = (specs.pending_update || {}) as Record<string, any>;

  delete specs.has_pending_update;
  delete specs.pending_update;

  if (input.action === "APPROVE") {
    const updated = await prisma.listing.update({
      where: { id: input.id },
      data: {
        approval_status: "APPROVED",
        is_available: true,
        rejection_reason: null,
        specs,
        ...(hasPendingUpdate && pendingUpdate.title ? { title: String(pendingUpdate.title) } : {}),
        ...(hasPendingUpdate && pendingUpdate.description
          ? { description: String(pendingUpdate.description) }
          : {}),
        ...(hasPendingUpdate && pendingUpdate.price !== undefined
          ? { price: Number(pendingUpdate.price) }
          : {}),
        ...(hasPendingUpdate && pendingUpdate.address
          ? { address: String(pendingUpdate.address) }
          : {}),
        ...(hasPendingUpdate && pendingUpdate.district
          ? { district: String(pendingUpdate.district) }
          : {}),
        ...(hasPendingUpdate && pendingUpdate.city ? { city: String(pendingUpdate.city) } : {}),
        ...(hasPendingUpdate && Array.isArray(pendingUpdate.images)
          ? { images: pendingUpdate.images }
          : {}),
        ...(hasPendingUpdate && Array.isArray(pendingUpdate.amenities)
          ? { amenities: pendingUpdate.amenities }
          : {}),
      },
    });
    invalidateListingsCache();
    return mapDatabaseRecordToListingItem(updated, false);
  }

  const reason =
    input.rejection_reason?.trim() || "Informasi listing belum memenuhi syarat kurasi Tapak.";
  const updated = await prisma.listing.update({
    where: { id: input.id },
    data: hasPendingUpdate
      ? { specs, rejection_reason: reason }
      : { approval_status: "REJECTED", is_available: false, rejection_reason: reason, specs },
  });
  invalidateListingsCache();
  return mapDatabaseRecordToListingItem(updated, false);
}
