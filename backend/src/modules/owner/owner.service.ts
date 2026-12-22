import { prisma } from "../../config/prisma";
import { SessionUser } from "../auth/auth.session";

const DAY_NAMES_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function buildOwnerWhere(user: SessionUser) {
  return {
    OR: [
      { owner_id: user.id },
      { owner_email: { equals: user.email.toLowerCase(), mode: "insensitive" as const } },
    ],
  };
}

function buildSparklineLast7Days(leads: Array<{ created_at: Date }>) {
  const buckets = new Map<string, { day: string; count: number }>();
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, { day: DAY_NAMES_ID[d.getDay()], count: 0 });
  }

  for (const l of leads) {
    const key = new Date(l.created_at).toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (bucket) bucket.count += 1;
  }

  const values = Array.from(buckets.values());
  const maxCount = Math.max(...values.map((v) => v.count), 0);
  return values.map((v) => ({
    day: v.day,
    count: v.count,
    height: maxCount > 0 ? Math.max(8, Math.round((v.count / maxCount) * 40)) : 6,
    isPeak: maxCount > 0 && v.count === maxCount,
  }));
}

function formatTimeAgo(date: Date): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}j lalu`;
  return `${Math.floor(diffHours / 24)}h lalu`;
}

export async function getOwnerCountsService(user: SessionUser) {
  const ownerFilter = buildOwnerWhere(user);
  const [propertyCount, unreadLeadsCount, visitScheduleCount] = await Promise.all([
    prisma.listing.count({ where: ownerFilter }),
    prisma.leadInquiry.count({ where: { ...ownerFilter, status: "UNREAD" } }),
    prisma.leadInquiry.count({
      where: { ...ownerFilter, lead_type: "VISIT_SCHEDULE", status: { in: ["UNREAD", "SCHEDULED"] } },
    }),
  ]);
  return { propertyCount, unreadLeadsCount, visitScheduleCount };
}

export async function getOwnerDashboardService(user: SessionUser) {
  const ownerFilter = buildOwnerWhere(user);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const [listings, activeSub, payments, leadsLast60d, recentLeads, sidebarCounts] =
    await Promise.all([
      prisma.listing.findMany({
        where: ownerFilter,
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          deposit: true,
          maintenance_fee: true,
          transaction_type: true,
          property_type: true,
          verification_tier: true,
          area_sqm: true,
          district: true,
          city: true,
          images: true,
          is_available: true,
          approval_status: true,
          rejection_reason: true,
          created_at: true,
          updated_at: true,
        },
        orderBy: { created_at: "desc" },
        take: 100,
      }),
      prisma.subscription.findFirst({
        where: { user_id: user.id, is_active: true, end_date: { gt: now } },
        orderBy: { end_date: "desc" },
      }),
      prisma.payment.findMany({
        where: { user_id: user.id },
        select: {
          id: true,
          order_id: true,
          amount: true,
          payment_method: true,
          status: true,
          created_at: true,
        },
        orderBy: { created_at: "desc" },
        take: 20,
      }),
      prisma.leadInquiry.findMany({
        where: { ...ownerFilter, created_at: { gte: sixtyDaysAgo } },
        select: { id: true, listing_id: true, created_at: true },
        orderBy: { created_at: "desc" },
        take: 1000,
      }),
      prisma.leadInquiry.findMany({
        where: ownerFilter,
        select: {
          id: true,
          sender_name: true,
          sender_phone: true,
          message: true,
          tag: true,
          lead_type: true,
          status: true,
          created_at: true,
          listing: { select: { id: true, title: true, property_type: true } },
        },
        orderBy: { created_at: "desc" },
        take: 10,
      }),
      getOwnerCountsService(user),
    ]);

  const listingIds = listings.map((l) => l.id);
  const viewsByListing =
    listingIds.length > 0
      ? await prisma.listingView.groupBy({
          by: ["listing_id"],
          _count: { id: true },
          where: { listing_id: { in: listingIds }, viewed_at: { gte: thirtyDaysAgo } },
        })
      : [];

  const viewMap = new Map(viewsByListing.map((v) => [v.listing_id, v._count.id]));
  const leadCountMap = new Map<string, number>();
  let leadsCurrent30 = 0;
  let leadsPrev30 = 0;
  const leadsForSparkline: Array<{ created_at: Date }> = [];

  for (const lead of leadsLast60d) {
    if (lead.created_at >= thirtyDaysAgo) {
      leadsCurrent30 += 1;
      leadCountMap.set(lead.listing_id, (leadCountMap.get(lead.listing_id) || 0) + 1);
      leadsForSparkline.push(lead);
    } else {
      leadsPrev30 += 1;
    }
  }

  const viewsTotal30d = Array.from(viewMap.values()).reduce((acc, n) => acc + n, 0);
  const deltaPct =
    leadsPrev30 === 0
      ? leadsCurrent30 > 0
        ? 100
        : 0
      : Math.round(((leadsCurrent30 - leadsPrev30) / leadsPrev30) * 100);

  const statusDistribution = {
    active: listings.filter((l) => l.approval_status === "APPROVED" && l.is_available).length,
    pending: listings.filter((l) => l.approval_status === "PENDING").length,
    expired: listings.filter((l) => !l.is_available || l.approval_status === "REJECTED").length,
  };

  const remainingDays = activeSub
    ? Math.max(0, Math.ceil((activeSub.end_date.getTime() - now.getTime()) / 86400000))
    : 0;

  return {
    properties: listings.map((l) => ({
      ...l,
      price: Number(l.price) || 0,
      deposit: l.deposit ? Number(l.deposit) : 0,
      maintenance_fee: l.maintenance_fee ? Number(l.maintenance_fee) : 0,
      views_count: viewMap.get(l.id) || 0,
      leads_count: leadCountMap.get(l.id) || 0,
    })),
    subscription: activeSub
      ? {
          id: activeSub.id,
          package_name: activeSub.package_name,
          quota_total: activeSub.quota_total,
          quota_used: listings.length,
          remaining_days: remainingDays,
          end_date: activeSub.end_date.toISOString(),
        }
      : null,
    payments: payments.map((p) => ({
      ...p,
      amount: Number(p.amount) || 0,
    })),
    kpi: {
      whatsappClicksTotal: leadsCurrent30,
      whatsappClicksDeltaPct: deltaPct,
      sparkline: buildSparklineLast7Days(leadsForSparkline),
      viewsTotal30d,
      viewsAvgPerDay: Math.round(viewsTotal30d / 30),
      statusDistribution,
    },
    recentLeads: recentLeads.map((r) => ({
      id: r.id,
      name: r.sender_name,
      phone: r.sender_phone || "",
      tag: r.tag,
      message: r.message,
      leadType: r.lead_type,
      status: r.status,
      timeAgo: formatTimeAgo(r.created_at),
      propertyTitle: r.listing?.title || "Properti Tapak",
      propertyType: r.listing?.property_type === "Rumah" ? "house" : "apartment",
    })),
    sidebarCounts,
  };
}
