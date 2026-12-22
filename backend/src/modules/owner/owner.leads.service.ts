import { LeadStatus, LeadType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { isAdminRole, SessionUser } from "../auth/auth.session";
import { buildOwnerWhere, getOwnerCountsService } from "./owner.service";

export interface OwnerLeadFilter {
  type?: string;
  status?: string;
  q?: string;
}

const VALID_LEAD_TYPES = new Set<string>(Object.values(LeadType));
const VALID_LEAD_STATUSES = new Set<string>(Object.values(LeadStatus));

const LEAD_SELECT = {
  id: true,
  listing_id: true,
  lead_type: true,
  sender_name: true,
  sender_phone: true,
  message: true,
  tag: true,
  visit_date: true,
  status: true,
  created_at: true,
  updated_at: true,
  listing: {
    select: {
      id: true,
      title: true,
      slug: true,
      property_type: true,
      district: true,
      city: true,
      images: true,
    },
  },
} as const;

function buildLeadOwnershipWhere(user: SessionUser) {
  const ownerWhere = buildOwnerWhere(user);
  return {
    OR: [...ownerWhere.OR, { listing: ownerWhere }],
  };
}

function mapLeadRow(row: {
  id: string;
  listing_id: string;
  lead_type: LeadType;
  sender_name: string;
  sender_phone: string | null;
  message: string;
  tag: string;
  visit_date: Date | null;
  status: LeadStatus;
  created_at: Date;
  updated_at: Date;
  listing: {
    id: string;
    title: string;
    slug: string;
    property_type: string;
    district: string;
    city: string;
    images: string[];
  };
}) {
  return {
    id: row.id,
    listingId: row.listing_id,
    leadType: row.lead_type,
    senderName: row.sender_name,
    senderPhone: row.sender_phone || "",
    message: row.message,
    tag: row.tag,
    visitDate: row.visit_date ? row.visit_date.toISOString() : null,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    listing: {
      id: row.listing.id,
      title: row.listing.title,
      slug: row.listing.slug,
      propertyType: row.listing.property_type,
      district: row.listing.district,
      city: row.listing.city,
      thumbnail: row.listing.images?.[0] || "",
    },
  };
}

export async function getOwnerLeadsService(user: SessionUser, filter: OwnerLeadFilter = {}) {
  const baseWhere = buildLeadOwnershipWhere(user);
  const andConditions: object[] = [baseWhere];

  if (filter.type && filter.type !== "ALL" && VALID_LEAD_TYPES.has(filter.type)) {
    andConditions.push({ lead_type: filter.type as LeadType });
  }
  if (filter.status && filter.status !== "ALL" && VALID_LEAD_STATUSES.has(filter.status)) {
    andConditions.push({ status: filter.status as LeadStatus });
  }
  if (filter.q && filter.q.trim().length > 0) {
    const q = filter.q.trim();
    andConditions.push({
      OR: [
        { sender_name: { contains: q, mode: "insensitive" } },
        { sender_phone: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
        { listing: { title: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const [leads, statusGroups, ownerListings] = await Promise.all([
    prisma.leadInquiry.findMany({
      where: { AND: andConditions },
      select: LEAD_SELECT,
      orderBy:
        filter.type === "VISIT_SCHEDULE"
          ? [{ visit_date: "asc" }, { created_at: "desc" }]
          : [{ created_at: "desc" }],
      take: 100,
    }),
    prisma.leadInquiry.groupBy({
      by: ["status"],
      _count: { id: true },
      where: baseWhere,
    }),
    prisma.listing.findMany({
      where: buildOwnerWhere(user),
      select: { id: true, title: true, district: true, city: true },
      orderBy: { created_at: "desc" },
      take: 100,
    }),
  ]);

  const countsByStatus: Record<LeadStatus, number> = {
    UNREAD: 0,
    REPLIED: 0,
    SCHEDULED: 0,
    DONE: 0,
  };
  for (const g of statusGroups) {
    countsByStatus[g.status] = g._count.id;
  }

  return {
    leads: leads.map(mapLeadRow),
    summary: {
      total: Object.values(countsByStatus).reduce((acc, n) => acc + n, 0),
      unread: countsByStatus.UNREAD,
      replied: countsByStatus.REPLIED,
      scheduled: countsByStatus.SCHEDULED,
      done: countsByStatus.DONE,
    },
    properties: ownerListings,
  };
}

export async function updateOwnerLeadStatusService(
  user: SessionUser,
  leadId: string,
  payload: { status: string; visit_date?: string | null }
) {
  if (!VALID_LEAD_STATUSES.has(payload.status)) {
    throw Object.assign(new Error("Status prospek tidak valid."), { status: 400 });
  }

  const existing = await prisma.leadInquiry.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      owner_id: true,
      owner_email: true,
      listing: { select: { owner_id: true, owner_email: true } },
    },
  });

  if (!existing) {
    throw Object.assign(new Error("Data prospek tidak ditemukan."), { status: 404 });
  }

  const emailLower = user.email.toLowerCase();
  const isAuthorized =
    isAdminRole(user.role) ||
    existing.owner_id === user.id ||
    existing.owner_email?.toLowerCase() === emailLower ||
    existing.listing.owner_id === user.id ||
    existing.listing.owner_email?.toLowerCase() === emailLower;

  if (!isAuthorized) {
    throw Object.assign(new Error("Anda tidak memiliki izin memperbarui prospek ini."), {
      status: 403,
    });
  }

  let parsedVisitDate: Date | null | undefined = undefined;
  if (payload.visit_date !== undefined) {
    if (payload.visit_date === null || payload.visit_date === "") {
      parsedVisitDate = null;
    } else {
      const dt = new Date(payload.visit_date);
      if (Number.isNaN(dt.getTime())) {
        throw Object.assign(new Error("Format tanggal kunjungan tidak valid."), { status: 400 });
      }
      parsedVisitDate = dt;
    }
  }

  const updated = await prisma.leadInquiry.update({
    where: { id: leadId },
    data: {
      status: payload.status as LeadStatus,
      ...(parsedVisitDate !== undefined ? { visit_date: parsedVisitDate } : {}),
      ...(payload.status === "SCHEDULED" && parsedVisitDate
        ? { lead_type: LeadType.VISIT_SCHEDULE, tag: "#JadwalSurvei" }
        : {}),
    },
    select: LEAD_SELECT,
  });

  const sidebarCounts = await getOwnerCountsService(user);
  return { lead: mapLeadRow(updated), sidebarCounts };
}

export async function createOwnerVisitService(
  user: SessionUser,
  input: {
    listing_id: string;
    sender_name: string;
    sender_phone?: string;
    visit_date: string;
    message?: string;
  }
) {
  const listing = await prisma.listing.findUnique({
    where: { id: input.listing_id },
    select: { id: true, title: true, owner_id: true, owner_email: true },
  });

  if (!listing) {
    throw Object.assign(new Error("Properti tidak ditemukan."), { status: 404 });
  }

  const emailLower = user.email.toLowerCase();
  const isOwner =
    isAdminRole(user.role) ||
    listing.owner_id === user.id ||
    listing.owner_email?.toLowerCase() === emailLower;

  if (!isOwner) {
    throw Object.assign(new Error("Anda tidak memiliki izin menjadwalkan survei untuk unit ini."), {
      status: 403,
    });
  }

  const visitDate = new Date(input.visit_date);
  if (Number.isNaN(visitDate.getTime())) {
    throw Object.assign(new Error("Tanggal dan waktu kunjungan tidak valid."), { status: 400 });
  }

  const created = await prisma.leadInquiry.create({
    data: {
      listing_id: listing.id,
      owner_id: listing.owner_id || user.id,
      owner_email: listing.owner_email || user.email,
      lead_type: LeadType.VISIT_SCHEDULE,
      sender_name: input.sender_name.trim(),
      sender_phone: input.sender_phone?.trim() || null,
      message:
        input.message?.trim() ||
        `Jadwal kunjungan survei unit "${listing.title}" bersama ${input.sender_name.trim()}.`,
      tag: "#JadwalSurvei",
      visit_date: visitDate,
      status: LeadStatus.SCHEDULED,
    },
    select: LEAD_SELECT,
  });

  const sidebarCounts = await getOwnerCountsService(user);
  return { lead: mapLeadRow(created), sidebarCounts };
}
