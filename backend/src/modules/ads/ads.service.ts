import { prisma } from "../../config/prisma";
import { DEFAULT_AD_SLOT_CONFIGS } from "../../config/defaults";
import { SessionUser, isAdminRole } from "../auth/auth.session";

function mapSlotToFrontend(slot: any) {
  return {
    type: slot.slot_type,
    name: slot.name,
    description: slot.description,
    dimensionLabel: slot.dimension_label,
    maxRotationSlots: slot.max_rotation_slots,
    isOpen: Boolean(slot.is_active),
    rates: Array.isArray(slot.rates) ? slot.rates : [],
  };
}

function mapBookingToFrontend(b: any) {
  return {
    id: b.id,
    slotType: b.slot_type,
    ownerEmail: b.owner_email,
    ownerName: b.owner_name,
    title: b.title,
    tag: b.tag ?? undefined,
    subtitle: b.subtitle ?? undefined,
    imageUrl: b.image_url,
    targetUrl: b.target_url,
    ctaText: b.cta_text,
    startDate: new Date(b.start_date).toISOString().slice(0, 10),
    endDate: new Date(b.end_date).toISOString().slice(0, 10),
    paymentSource: b.payment_source,
    amountPaid: Number(b.amount_paid) || 0,
    status: b.status,
    rejectionNote: b.rejection_note ?? null,
    isActive: Boolean(b.is_active),
    isExclusive: Boolean(b.is_exclusive),
    sidePosition: b.side_position ?? undefined,
    createdAt: new Date(b.created_at).toISOString(),
  };
}

export async function getAdSlotsService() {
  const rows = await prisma.adSlotConfig.findMany({ take: 20 });
  if (rows.length === 0) {
    return DEFAULT_AD_SLOT_CONFIGS.map(mapSlotToFrontend);
  }
  return rows.map(mapSlotToFrontend);
}

export async function updateAdSlotsService(slots: any[]) {
  for (const s of slots) {
    const slotType = String(s.type || s.slot_type || "");
    if (!slotType) continue;
    const rates = Array.isArray(s.rates) ? s.rates : [];
    const firstRate = rates[0]?.priceRupiah && rates[0]?.days
      ? Math.round(Number(rates[0].priceRupiah) / Number(rates[0].days))
      : 50000;

    await prisma.adSlotConfig.upsert({
      where: { slot_type: slotType },
      update: {
        name: String(s.name || slotType),
        description: String(s.description || ""),
        dimension_label: String(s.dimensionLabel || s.dimension_label || ""),
        max_rotation_slots: Number(s.maxRotationSlots ?? s.max_rotation_slots ?? 5),
        price_per_day: firstRate,
        rates,
        is_active: s.isOpen !== false && s.is_active !== false,
      },
      create: {
        id: slotType,
        slot_type: slotType,
        name: String(s.name || slotType),
        description: String(s.description || ""),
        dimension_label: String(s.dimensionLabel || s.dimension_label || ""),
        max_rotation_slots: Number(s.maxRotationSlots ?? s.max_rotation_slots ?? 5),
        price_per_day: firstRate,
        rates,
        is_active: s.isOpen !== false && s.is_active !== false,
      },
    });
  }
  return getAdSlotsService();
}

export async function listAdBookingsService(authUser: SessionUser, ownerEmailQuery?: string) {
  const isAdmin = isAdminRole(authUser.role);
  const filterEmail = isAdmin
    ? ownerEmailQuery?.trim().toLowerCase()
    : authUser.email.toLowerCase();

  const where = filterEmail
    ? { owner_email: { equals: filterEmail, mode: "insensitive" as const } }
    : undefined;

  const [rows, all, pending, approved, rejected] = await Promise.all([
    prisma.adBooking.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: 100,
    }),
    prisma.adBooking.count({ where }),
    prisma.adBooking.count({ where: { ...where, status: "PENDING" } }),
    prisma.adBooking.count({ where: { ...where, status: "APPROVED" } }),
    prisma.adBooking.count({ where: { ...where, status: "REJECTED" } }),
  ]);

  return {
    data: rows.map(mapBookingToFrontend),
    counts: { all, pending, approved, rejected },
  };
}

export async function createAdBookingService(body: any, authUser: SessionUser) {
  const created = await prisma.adBooking.create({
    data: {
      slot_type: String(body.slotType || "BILLBOARD_HOME"),
      user_id: authUser.id,
      owner_email: authUser.email.toLowerCase(),
      owner_name: String(body.ownerName || authUser.name || authUser.email.split("@")[0]),
      title: String(body.title).trim(),
      tag: body.tag ? String(body.tag).trim() : null,
      subtitle: body.subtitle ? String(body.subtitle).trim() : null,
      image_url: String(body.imageUrl).trim(),
      target_url: String(body.targetUrl || "/explore").trim(),
      cta_text: String(body.ctaText || "Lihat Unit").trim(),
      start_date: new Date(body.startDate),
      end_date: new Date(body.endDate),
      payment_source: body.paymentSource === "PACKAGE_INCLUDED" ? "PACKAGE_INCLUDED" : "PAID",
      amount_paid: Number(body.amountPaid || 0),
      status: "PENDING",
      is_active: true,
      is_exclusive: Boolean(body.isExclusive),
      side_position: body.sidePosition ? String(body.sidePosition) : null,
    },
  });
  return mapBookingToFrontend(created);
}

export async function moderateAdBookingService(input: {
  id: string;
  action: "APPROVE" | "REJECT";
  rejectionNote?: string;
}) {
  const existing = await prisma.adBooking.findUnique({ where: { id: input.id } });
  if (!existing) {
    throw Object.assign(new Error("Pengajuan iklan tidak ditemukan."), { status: 404 });
  }

  const updated = await prisma.adBooking.update({
    where: { id: input.id },
    data:
      input.action === "APPROVE"
        ? { status: "APPROVED", rejection_note: null, is_active: true }
        : {
            status: "REJECTED",
            rejection_note:
              input.rejectionNote?.trim() || "Materi iklan belum memenuhi standar kurasi Tapak.",
          },
  });
  return mapBookingToFrontend(updated);
}
